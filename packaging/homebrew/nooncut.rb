class Nooncut < Formula
  desc "Local, private video editor, CLI, MCP server, and AI agent skill"
  homepage "https://github.com/aemwhozz/lume-video"
  url "https://github.com/aemwhozz/lume-video/releases/download/v2.5.0/nooncut.tgz"
  sha256 "ee792b6a0e494d02f04f9dfcbea50b915c3da99d53c829d84d1b40ba04b22e7e"
  license "AGPL-3.0-only"

  on_macos do
    depends_on arch: :arm64
  end

  depends_on "ffmpeg"
  depends_on "node"
  depends_on "python@3.12"

  def install
    libexec.install Dir["*"]
    (bin/"nooncut").write_env_script(
      libexec/"scripts/cli.mjs",
      PATH: "#{Formula["node"].opt_bin}:#{Formula["python@3.12"].opt_bin}:#{Formula["ffmpeg"].opt_bin}:$PATH"
    )
  end

  def caveats
    <<~EOS
      Run the local runtime setup once after installing:
        nooncut setup

      Use --lite to skip the 1.62 GB Whisper Turbo model:
        nooncut setup --lite
    EOS
  end

  test do
    assert_match "Nooncut", shell_output("#{bin}/nooncut help")
  end
end
