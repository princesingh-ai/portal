/**
 * Drop the generated welcome assets in this folder, then uncomment the lines
 * that point at them. Metro resolves require() at bundle time, so a missing
 * file cannot be guarded at runtime.
 *
 * Expected files: intro_video.mp4, collage_1.png, collage_2.png, collage_3.png
 */
export const media: {
  introVideo: number | null;
  collage: number[];
} = {
  introVideo: null, // require('./intro_video.mp4'),
  collage: [
    // require('./collage_1.png'),
    // require('./collage_2.png'),
    // require('./collage_3.png'),
  ],
};
