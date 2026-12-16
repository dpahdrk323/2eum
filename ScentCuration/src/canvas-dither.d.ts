declare module 'canvas-dither' {
  interface CanvasDitherApi {
    grayscale(image: ImageData): ImageData
    threshold(image: ImageData, threshold: number): ImageData
    bayer(image: ImageData, threshold: number): ImageData
    floydsteinberg(image: ImageData): ImageData
    atkinson(image: ImageData): ImageData
  }
  const CanvasDither: CanvasDitherApi
  export default CanvasDither
}
