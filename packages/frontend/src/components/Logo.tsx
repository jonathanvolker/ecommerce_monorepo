// El PNG del logo mide 1920x1080 pero el dibujo ocupa solo una parte.
// Este componente recorta el margen transparente sin modificar el archivo.
const IMAGE = { width: 1920, height: 1080 };
const DRAWING = { x: 326, y: 362, width: 1200, height: 310 };

export default function Logo({ height = 40 }: { height?: number }) {
  const scale = height / DRAWING.height;

  return (
    <span
      className="block relative overflow-hidden"
      style={{ width: DRAWING.width * scale, height }}
    >
      <img
        src="/sexysecret.png"
        alt="SexySecret"
        className="absolute max-w-none"
        style={{
          width: IMAGE.width * scale,
          height: IMAGE.height * scale,
          left: -DRAWING.x * scale,
          top: -DRAWING.y * scale,
        }}
      />
    </span>
  );
}
