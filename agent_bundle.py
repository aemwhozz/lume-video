"""Package only the planner. No client media, local projects or device settings."""
import io
import sys
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parent / "agent-kit"
name = "nooncut-planner"
folder = root / "skills" / name
mode, output = sys.argv[1:]
if mode not in ("plugin", "skill"):
    raise ValueError("Choose plugin or skill")
files = [folder / "SKILL.md", folder / "references/plan.md"]
if mode == "plugin":
    files.extend([folder / "agents/openai.yaml", root / "plugin.json", root / "assets/nooncut.png"])
data = io.BytesIO()
with zipfile.ZipFile(data, "w", zipfile.ZIP_DEFLATED) as archive:
    for file in files:
        if not file.is_file() or file.resolve() != file or file.stat().st_size > 1024 * 1024:
            raise ValueError("Invalid agent resource")
        relative = file.relative_to(root if mode == "plugin" else folder.parent)
        archive.write(file, relative.as_posix())
if output == "-":
    sys.stdout.buffer.write(data.getvalue())
else:
    Path(output).write_bytes(data.getvalue())
