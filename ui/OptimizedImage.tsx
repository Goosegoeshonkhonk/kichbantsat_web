/* eslint-disable @next/next/no-img-element */
import { preload } from "react-dom";
import { getImageProps, type ImageProps } from "next/image";

/** Server-rendered responsive image that keeps Next's loader without hydrating next/image. */
export function OptimizedImage({ preload: shouldPreload, ...image }: ImageProps) {
  const { props } = getImageProps({ ...image, unoptimized: typeof image.src === "string" && image.src.startsWith("https://") ? true : image.unoptimized, preload: shouldPreload });

  if (shouldPreload) {
    preload(props.src, {
      as: "image",
      fetchPriority: "high",
      imageSrcSet: props.srcSet,
      imageSizes: props.sizes,
    });
  }

  return <img {...props} alt={image.alt} />;
}
