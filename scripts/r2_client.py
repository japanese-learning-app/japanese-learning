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

    def _signed_request(self, method: str, canonical_uri: str, query_params: dict = None, body: bytes = b"", extra_headers: dict = None, timeout: int = 30):
        payload_hash = hashlib.sha256(body).hexdigest()
        now = datetime.datetime.utcnow()
        amzdate = now.strftime("%Y%m%dT%H%M%SZ")
        datestamp = now.strftime("%Y%m%d")
        region = "auto"
        service = "s3"

        qs = ""
        if query_params:
            qs = "&".join(
                f"{urllib.parse.quote(str(k), safe='-_.~')}={urllib.parse.quote(str(v), safe='-_.~')}"
                for k, v in sorted(query_params.items())
            )

        headers_map = {
            "host": self.host,
            "x-amz-content-sha256": payload_hash,
            "x-amz-date": amzdate,
        }
        if extra_headers:
            for k, v in extra_headers.items():
                headers_map[k.lower()] = v

        sorted_keys = sorted(headers_map.keys())
        canonical_headers = "".join(f"{k}:{headers_map[k]}\n" for k in sorted_keys)
        signed_headers = ";".join(sorted_keys)
        canonical_request = f"{method}\n{canonical_uri}\n{qs}\n{canonical_headers}\n{signed_headers}\n{payload_hash}"
        req_hash = hashlib.sha256(canonical_request.encode("utf-8")).hexdigest()
        credential_scope = f"{datestamp}/{region}/{service}/aws4_request"
        string_to_sign = f"AWS4-HMAC-SHA256\n{amzdate}\n{credential_scope}\n{req_hash}"
        signing_key = _get_signature_key(self.secret_access_key, datestamp, region, service)
        signature = hmac.new(signing_key, string_to_sign.encode("utf-8"), hashlib.sha256).hexdigest()
        auth_header = (
            f"AWS4-HMAC-SHA256 Credential={self.access_key_id}/{credential_scope}, "
            f"SignedHeaders={signed_headers}, Signature={signature}"
        )

        url = self.endpoint + canonical_uri + (f"?{qs}" if qs else "")
        req_headers = {
            "x-amz-content-sha256": payload_hash,
            "x-amz-date": amzdate,
            "Authorization": auth_header,
        }
        if extra_headers:
            req_headers.update(extra_headers)
        req = urllib.request.Request(url, data=(body if body else None), method=method, headers=req_headers)
        return urllib.request.urlopen(req, timeout=timeout)

    def delete_object(self, object_key: str, retries: int = 3) -> bool:
        object_key = object_key.lstrip("/")
        quoted_key = "/".join(urllib.parse.quote(seg, safe="-_.~") for seg in object_key.split("/"))
        canonical_uri = f"/{self.bucket}/{quoted_key}"
        last_err = None
        for _ in range(retries):
            try:
                with self._signed_request("DELETE", canonical_uri) as resp:
                    return resp.status in (200, 204)
            except urllib.error.HTTPError as e:
                if e.code == 404:
                    return True
                last_err = e
            except Exception as e:
                last_err = e
        raise RuntimeError(f"Failed to delete {object_key} from R2: {last_err}")

    def list_objects(self, prefix: str = "") -> list:
        import xml.etree.ElementTree as ET
        keys = []
        token = None
        canonical_uri = f"/{self.bucket}"
        while True:
            qp = {"list-type": "2", "max-keys": "1000"}
            if prefix:
                qp["prefix"] = prefix
            if token:
                qp["continuation-token"] = token
            with self._signed_request("GET", canonical_uri, query_params=qp, timeout=30) as resp:
                xml_bytes = resp.read()
            root = ET.fromstring(xml_bytes)
            ns = ""
            if root.tag.startswith("{"):
                ns = root.tag.split("}")[0] + "}"
            for content in root.findall(f"{ns}Contents"):
                k = content.find(f"{ns}Key")
                if k is not None and k.text:
                    keys.append(k.text)
            is_trunc = root.find(f"{ns}IsTruncated")
            if is_trunc is not None and is_trunc.text == "true":
                nt = root.find(f"{ns}NextContinuationToken")
                token = nt.text if nt is not None else None
                if not token:
                    break
            else:
                break
        return keys
