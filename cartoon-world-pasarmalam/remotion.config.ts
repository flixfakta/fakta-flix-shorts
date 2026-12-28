import { Config } from "@remotion/cli/config";
// PNG frames: JPEG intermediate frames make flat fills and gradients "boil" from frame to frame
Config.setVideoImageFormat("png");
Config.setChromiumOpenGlRenderer("angle");
