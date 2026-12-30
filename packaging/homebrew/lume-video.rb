class LumeVideo < Formula
  desc "Local, private video editor, CLI, MCP server, and AI agent skill"
  homepage "https://github.com/aemwhozz/lume-video"
  url "https://github.com/aemwhozz/lume-video/releases/download/v2.0.0/lume-video.tgz"
  sha256 "9f93067bcda46e85cb333f5c4eeab1335217641f4924043093d2f4d61ce3838d"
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
