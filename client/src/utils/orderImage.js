const WIDTH = 1080;
const PADDING = 48;
const LINE_HEIGHT = 46;
const FONT = "32px Arial, sans-serif";

function wrapText(ctx, text, maxWidth) {
  return text.split("\n").flatMap((paragraph) => {
    const lines = [];
    let line = "";
    for (const word of paragraph.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    lines.push(line);
    return lines;
  });
}

async function createOrderImage(imageUrl, text) {
  const response = await fetch(imageUrl, { mode: "cors", cache: "reload" });
  if (!response.ok) throw new Error("Không tải được ảnh sản phẩm.");
  const bitmap = await createImageBitmap(await response.blob());

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  ctx.font = FONT;
  const lines = wrapText(ctx, text, WIDTH - PADDING * 2);

  // Giữ nguyên tỉ lệ ảnh, cao tối đa 1080px
  const scale = Math.min(WIDTH / bitmap.width, 1080 / bitmap.height);
  const imageWidth = bitmap.width * scale;
  const imageHeight = bitmap.height * scale;

  canvas.width = WIDTH;
  canvas.height = Math.ceil(
    imageHeight + lines.length * LINE_HEIGHT + PADDING * 2,
  );

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, (WIDTH - imageWidth) / 2, 0, imageWidth, imageHeight);

  ctx.font = FONT; // đổi kích thước canvas sẽ reset font
  ctx.fillStyle = "#222222";
  ctx.textBaseline = "top";
  lines.forEach((line, index) => {
    ctx.fillText(line, PADDING, imageHeight + PADDING + index * LINE_HEIGHT);
  });

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("Không tạo được ảnh.")),
      "image/png",
    );
  });
}

export async function copyOrderImage(imageUrl, text) {
  if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
    throw new Error("Trình duyệt không hỗ trợ sao chép ảnh.");
  }
  // Truyền Promise vào ClipboardItem để Safari không chặn
  await navigator.clipboard.write([
    new ClipboardItem({ "image/png": createOrderImage(imageUrl, text) }),
  ]);
}
