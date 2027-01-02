"""Extract one bounded Nooncut distribution into a fresh private staging directory."""
from pathlib import Path
import re
import shutil
import stat
import sys
import zipfile


def unpack(archive, dest):
    root = Path(dest).resolve()
    root.mkdir(mode=0o700, exist_ok=False)
    with zipfile.ZipFile(archive) as z:
        files = z.infolist()
        if not 1 <= len(files) <= 3000 or sum(f.file_size for f in files) > 192 * 1024**2:
            raise ValueError("Package limits")
        seen = set()
        entries = []
        for f in files:
            name = f.orig_filename
            parts = name.removesuffix("/").split("/")
            if name != f.filename or parts[0] not in ("nooncut", "lume-video") or len(name) > 220:
                raise ValueError("Package location")
            for part in parts:
                if (not re.fullmatch(r"[a-zA-Z0-9_. -]+", part) or part.endswith((".", " "))
                        or re.fullmatch(r"(?i)(con|prn|aux|nul|com\d|lpt\d)", part.split(".")[0])):
                    raise ValueError("Package entry")
            mode = stat.S_IFMT(f.external_attr >> 16)
            if (mode not in (0, stat.S_IFDIR if f.is_dir() else stat.S_IFREG)
                    or f.flag_bits & 1 or f.file_size > 32 * 1024**2
                    or f.compress_type not in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED)):
                raise ValueError("Unsupported package type")
            target = root.joinpath(*parts)
            key = str(target).casefold()
            if key in seen or not target.resolve().is_relative_to(root):
                raise ValueError("Package entry conflict")
            seen.add(key)
            entries.append((f, target))
        for f, target in entries:
            if f.is_dir():
                target.mkdir(mode=0o700, parents=True, exist_ok=True)
            else:
                target.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
                with z.open(f) as src, target.open("xb") as out:
                    shutil.copyfileobj(src, out, 1024 * 128)
                if target.stat().st_size != f.file_size:
                    raise ValueError("Incomplete download")


if __name__ == "__main__":
    unpack(*sys.argv[1:])
