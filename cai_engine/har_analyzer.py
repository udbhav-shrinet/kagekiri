"""HAR traffic analyzer and reverse engineering tool for Character.AI.

Inspired by kalil0321/reverse-api-engineer.
Parses captured browser HTTP Archive (HAR) files from Character.AI sessions
to extract session tokens, endpoints, character metadata, and request turn structures.
"""

import json
from typing import Dict, Any, List, Optional

class CAIHarAnalyzer:
    """Extracts Character.AI API traffic patterns from browser HAR dumps."""

    KNOWN_PATTERNS = [
        "neo.character.ai",
        "character.ai/api/trpc",
        "plus.character.ai",
        "/turns/new",
        "/chat/turn/create"
    ]

    def __init__(self, har_data: Dict[str, Any]):
        self.har_data = har_data

    @classmethod
    def from_file(cls, filepath: str) -> "CAIHarAnalyzer":
        with open(filepath, "r", encoding="utf-8") as f:
            data = json.load(f)
        return cls(data)

    def extract_cai_endpoints(self) -> List[Dict[str, Any]]:
        """Identify Character.AI API requests within HAR log entries."""
        entries = self.har_data.get("log", {}).get("entries", [])
        cai_entries = []

        for entry in entries:
            req = entry.get("request", {})
            url = req.get("url", "")
            method = req.get("method", "")
            
            if any(pattern in url for pattern in self.KNOWN_PATTERNS):
                headers = {h["name"].lower(): h["value"] for h in req.get("headers", [])}
                auth_header = headers.get("authorization", "")
                cookie_header = headers.get("cookie", "")
                
                post_data = req.get("postData", {}).get("text", "")
                parsed_post = None
                if post_data:
                    try:
                        parsed_post = json.loads(post_data)
                    except Exception:
                        parsed_post = post_data

                cai_entries.append({
                    "url": url,
                    "method": method,
                    "authorization": auth_header[:25] + "..." if len(auth_header) > 25 else auth_header,
                    "has_token": bool(auth_header or "cai_token" in cookie_header),
                    "post_data": parsed_post,
                    "status": entry.get("response", {}).get("status", 0)
                })

        return cai_entries

    def generate_api_summary(self) -> Dict[str, Any]:
        """Generate a reverse-engineered specification summary from the capture."""
        endpoints = self.extract_cai_endpoints()
        return {
            "total_cai_calls_detected": len(endpoints),
            "endpoints_found": list({e["url"].split("?")[0] for e in endpoints}),
            "auth_methods": list({
                "Bearer" if "bearer" in e.get("authorization", "").lower()
                else "Token" if "token" in e.get("authorization", "").lower()
                else "Cookie/None"
                for e in endpoints
            }),
            "sample_calls": endpoints[:5]
        }
