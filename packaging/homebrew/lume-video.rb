class LumeVideo < Formula
  desc "Local, private video editor, CLI, MCP server, and AI agent skill"
  homepage "https://github.com/aemwhozz/nooncut"
  url "https://github.com/aemwhozz/nooncut/releases/download/v2.6.0/lume-video.tgz"
  sha256 "84734f45a32f7d5dd974db4df0823fd0d524259a449b0bbc7e0f7fe87d79afff"
  license "AGPL-3.0-only"

  on_macos do
    depends_on arch: :arm64
  end

  depends_on "ffmpeg"
  depends_on "node"
  depends_on "python@3.12"

  def install
    libexec.install Dir["*"]
    %w[nooncut lume].each do |name|
      (bin/name).write_env_script(
        libexec/"scripts/cli.mjs",
        PATH: "#{Formula["node"].opt_bin}:#{Formula["python@3.12"].opt_bin}:#{Formula["ffmpeg"].opt_bin}:$PATH"
      )
    end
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
    assert_match "Nooncut", shell_output("#{bin}/lume help")
  end
end
