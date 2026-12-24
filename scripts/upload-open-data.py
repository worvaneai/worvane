"""Puts the folder that open-data.ts built on Hugging Face. Files that did not change make no commit."""
import os, sys
from huggingface_hub import HfApi

out, who = sys.argv[1], os.environ.get("HF_NAME", "worvane")
api = HfApi(token=os.environ["HF_TOKEN"])
for folder, name, kind in (("receipts", "receipts", "dataset"), ("examples", "examples", "dataset"), ("space", "check-the-receipts", "space")):
    repo = f"{who}/{name}"
    api.create_repo(repo, repo_type=kind, exist_ok=True, **({"space_sdk": "static"} if kind == "space" else {}))
    r = api.upload_folder(repo_id=repo, repo_type=kind, folder_path=os.path.join(out, folder), commit_message=os.environ.get("NOTE", "Update"))
    print(repo, r.oid[:7])
