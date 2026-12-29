"""Local CPU transcription. Never accepts a model name or network fallback."""
import json
from pathlib import Path
import sys
import subprocess
import numpy as np
from faster_whisper import WhisperModel

def main():
    model_path, video, lang = sys.argv[1:]
    model=WhisperModel(str(Path(model_path).resolve(strict=True)),device="cpu",compute_type="int8",
                       local_files_only=True,cpu_threads=4)
    if lang!="auto" and lang not in model.supported_languages:
        raise ValueError(f"Idioma {lang} indisponível neste modelo. Usa --words com uma transcrição temporizada.")
    ff=str(Path(model_path).parent/"bin"/"ffmpeg.exe") if sys.platform=="win32" else "ffmpeg"
    pcm=subprocess.check_output([ff,"-nostdin","-v","error",
        "-protocol_whitelist","file,pipe","-i",video,"-map","0:a:0","-af","aresample=async=1:first_pts=0",
        "-ar","16000","-ac","1","-f","f32le","pipe:1"])
    segments,info=model.transcribe(np.frombuffer(pcm,dtype="<f4"),language=None if lang=="auto" else lang,beam_size=5,
                       word_timestamps=True,condition_on_previous_text=False,vad_filter=False)
    words=[]
    for s in segments:
        for w in s.words or []:
            if w.word.strip():
                words.append(dict(text=w.word.strip(),spaceBefore=w.word[0].isspace(),start=round(w.start,3),end=round(w.end,3),
                                  probability=round(w.probability,3)))
    print(json.dumps(dict(language=info.language,words=words),ensure_ascii=True))

if __name__=="__main__":
    main()
