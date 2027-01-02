class LumeVideo < Formula
  desc "Local, private video editor, CLI, MCP server, and AI agent skill"
  homepage "https://github.com/aemwhozz/lume-video"
  url "https://github.com/aemwhozz/lume-video/releases/download/v2.3.2/lume-video.tgz"
  sha256 "d71910ed9d437c1bc8a20d22d71fa649afa633fc808c3664ce8a44b054c2d6e6"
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
