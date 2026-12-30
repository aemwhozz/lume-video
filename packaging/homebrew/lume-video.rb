class LumeVideo < Formula
  desc "Local, private video editor, CLI, MCP server, and AI agent skill"
  homepage "https://github.com/aemwhozz/lume-video"
  url "https://github.com/aemwhozz/lume-video/releases/download/v2.1.0/lume-video.tgz"
  sha256 "ff21316052a946d304d4ce41385cc9bb5a4902e1595251eecdf6fb37e5b88d1d"
  license "AGPL-3.0-only"

  on_macos do
    depends_on arch: :arm64
  end

  depends_on "ffmpeg"
  depends_on "node"
  depends_on "python@3.12"

  def install
    libexec.install Dir["*"]
    (bin/"lume").write_env_script(
      libexec/"scripts/cli.mjs",
      PATH: "#{Formula["node"].opt_bin}:#{Formula["python@3.12"].opt_bin}:#{Formula["ffmpeg"].opt_bin}:$PATH"
    )
  end

  def caveats
    <<~EOS
      Run the local runtime setup once after installing:
        lume setup

      Use --lite to skip the 1.62 GB Whisper Turbo model:
        lume setup --lite
    EOS
  end

  test do
    assert_match "Lume Video", shell_output("#{bin}/lume help")
  end
end
