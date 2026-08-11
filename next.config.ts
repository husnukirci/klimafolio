import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // keep `next dev` from appending its generated agent-rules block to the
  // repo's CLAUDE.md (the working agreement is hand-maintained)
  agentRules: false,
};

export default nextConfig;
