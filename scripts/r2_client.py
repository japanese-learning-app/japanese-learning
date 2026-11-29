#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
scripts/r2_client.py

Pure-Python (zero external dependency) AWS Signature V4 S3 client for Cloudflare R2.
Reads credentials safely from git-ignored secrets/r2_config.json.
"""

import os
import json
import hmac
import hashlib
import datetime
import urllib.request
import urllib.error
import urllib.parse

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R2_CONFIG_PATH = os.path.join(REPO_ROOT, "secrets", "r2_config.json")


def load_r2_config() -> dict:
    if not os.path.exists(R2_CONFIG_PATH):
        raise FileNotFoundError(f"Missing R2 config at {R2_CONFIG_PATH}")
    with open(R2_CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def _sign(key: bytes, msg: str) -> bytes:
    return hmac.new(key, msg.encode("utf-8"), hashlib.sha256).digest()


def _get_signature_key(secret_key: str, date_stamp: str, region: str, service: str) -> bytes:
    k_date = _sign(("AWS4" + secret_key).encode("utf-8"), date_stamp)
    k_region = _sign(k_date, region)
    k_service = _sign(k_region, service)
    return _sign(k_service, "aws4_request")


class R2Client:
    def __init__(self, cfg: dict = None):
        self.cfg = cfg or load_r2_config()
        self.bucket = self.cfg["bucket"]
        self.endpoint = self.cfg["endpoint"].rstrip("/")
        self.public_url = self.cfg["public_url"].rstrip("/")
        self.access_key_id = self.cfg["access_key_id"]
        self.secret_access_key = self.cfg["secret_access_key"]
        self.host = self.endpoint.replace("https://", "").replace("http://", "")

    def put_bytes(
        self,
        object_key: str,
        data: bytes,
        content_type: str = "audio/mpeg",
        cache_control: str = "public, max-age=31536000, immutable",
        retries: int = 3,
    ) -> str:
        object_key = object_key.lstrip("/")
        quoted_key = "/".join(urllib.parse.quote(seg, safe="-_.~") for seg in object_key.split("/"))
        canonical_uri = f"/{self.bucket}/{quoted_key}"
        payload_hash = hashlib.sha256(data).hexdigest()

        last_err = None
        for attempt in range(retries):
            try:
                now = datetime.datetime.utcnow()
                amzdate = now.strftime("%Y%m%dT%H%M%SZ")
                datestamp = now.strftime("%Y%m%d")
                region = "auto"
                service = "s3"

                canonical_headers = (
                    f"cache-control:{cache_control}\n"
                    f"content-type:{content_type}\n"
                    f"host:{self.host}\n"
                    f"x-amz-content-sha256:{payload_hash}\n"
                    f"x-amz-date:{amzdate}\n"
                )
                signed_headers = "cache-control;content-type;host;x-amz-content-sha256;x-amz-date"
                canonical_request = (
                    f"PUT\n{canonical_uri}\n\n{canonical_headers}\n{signed_headers}\n{payload_hash}"
                )
                req_hash = hashlib.sha256(canonical_request.encode("utf-8")).hexdigest()
                credential_scope = f"{datestamp}/{region}/{service}/aws4_request"
                string_to_sign = f"AWS4-HMAC-SHA256\n{amzdate}\n{credential_scope}\n{req_hash}"
                signing_key = _get_signature_key(self.secret_access_key, datestamp, region, service)
                signature = hmac.new(signing_key, string_to_sign.encode("utf-8"), hashlib.sha256).hexdigest()
                auth_header = (
                    f"AWS4-HMAC-SHA256 Credential={self.access_key_id}/{credential_scope}, "
                    f"SignedHeaders={signed_headers}, Signature={signature}"
                )

                put_url = self.endpoint + canonical_uri
                req = urllib.request.Request(
                    put_url,
                    data=data,
                    method="PUT",
                    headers={
                        "Cache-Control": cache_control,
                        "Content-Type": content_type,
                        "x-amz-content-sha256": payload_hash,
                        "x-amz-date": amzdate,
                        "Authorization": auth_header,
                    },
                )
                with urllib.request.urlopen(req, timeout=30) as resp:
                    if resp.status not in (200, 201, 204):
                        raise RuntimeError(f"Unexpected R2 PUT status {resp.status}")
                return f"{self.public_url}/{quoted_key}"
            except Exception as e:
                last_err = e
        raise RuntimeError(f"Failed to upload {object_key} to R2 after {retries} retries: {last_err}")

    def head_public(self, object_key: str) -> bool:
        object_key = object_key.lstrip("/")
        quoted_key = "/".join(urllib.parse.quote(seg, safe="-_.~") for seg in object_key.split("/"))
        url = f"{self.public_url}/{quoted_key}"
        req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": "Mozilla/5.0"})
        try:
            with urllib.request.urlopen(req, timeout=10) as resp:
                return resp.status == 200
        except urllib.error.HTTPError:
            return False
