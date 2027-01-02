"""Write a portable OpenTimelineIO file bundle using only Python's standard library."""
import sys
import zipfile
from pathlib import Path

folder = Path(sys.argv[1])
output = folder / "Nooncut.otioz"
with zipfile.ZipFile(output, "x", compression=zipfile.ZIP_STORED, allowZip64=True) as package:
    package.writestr("version.txt", "1.0.0")
    package.write(folder / "content.otio", "content.otio")
    for media in sorted((folder / "media").iterdir()):
        if not media.is_file() or media.is_symlink() or media.suffix not in (".mov", ".wav"):
            raise ValueError("Unexpected media entry")
        package.write(media, "media/" + media.name)
with zipfile.ZipFile(output) as package:
    if package.testzip() is not None:
        raise ValueError("OTIOZ integrity check failed")
