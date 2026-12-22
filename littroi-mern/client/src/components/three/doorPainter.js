/**
 * Paints one entrance door (left or right half of the doors image) onto a 2D canvas, with the
 * gap between the doors filled by tiled marble so the pair reads as closed.
 *
 * Shared by the 3D scene (CinematicScene turns it into a texture) and the page's loading poster
 * (ImmersiveExperience draws the same pixels before three.js arrives), so the two match exactly.
 * No three.js import here: the poster ships in the main bundle.
 */
export function paintDoorHalf(img, side, isMobile = false) {
  const fullW = img.width;
  const fullH = img.height;
  const srcHalfW = Math.floor(fullW / 2);
  const srcX0 = side === "left" ? 0 : srcHalfW;
  // Normalize hardcoded crop coordinates from the original 8284x2681 master
  const rx = fullW / 8284;
  const ry = fullH / 2681;

  // Use 768px on mobile and 1280px on desktop (exact 1:1 with the 2560px door master)
  const outW = isMobile ? 768 : 1280;
  const outH = Math.round((outW * fullH) / srcHalfW);
  const sx = outW / srcHalfW;
  const sy = outH / fullH;

  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");

  const isLeft = side === "left";
  const frameEdge = Math.round(3725 * rx * sx);
  const seamMargin = 4; // ~4px per side (~8px total center slit)
  const innerStart = isLeft ? frameEdge - 16 : seamMargin;
  const innerEnd = isLeft ? outW - seamMargin : outW - frameEdge + 16;
  const innerW = Math.max(1, innerEnd - innerStart);

  // 1. Paint recessed inner marble leaf across the gap region using clean marble & moldings
  ctx.save();
  ctx.beginPath();
  ctx.rect(innerStart, 0, innerW, outH);
  ctx.clip();

  // Sample clean veined marble & matching horizontal bands (scaled to current image dimensions)
  const cleanColX = Math.round((isLeft ? 3310 : 8284 - 3405) * rx);
  const cleanColW = Math.max(1, Math.round(95 * rx));
  const moldColX = Math.round((isLeft ? 2980 : 8284 - 3400) * rx);
  const moldColW = Math.max(1, Math.round(420 * rx));

  // Helper to tile a horizontal band smoothly (mirrored alternating passes to avoid seams)
  const tileBand = (srcBandX, srcBandW, srcBandY, srcBandH, dstY, dstH) => {
    const tileW = Math.max(48, Math.round(srcBandW * sx));
    const count = Math.ceil(innerW / tileW) + 1;
    for (let i = 0; i < count; i++) {
      const dx = innerStart + i * tileW;
      ctx.save();
      if (i % 2 === 1) {
        ctx.translate(dx + tileW, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(img, srcBandX, srcBandY, srcBandW, srcBandH, 0, dstY, tileW, dstH);
      } else {
        ctx.drawImage(img, srcBandX, srcBandY, srcBandW, srcBandH, dx, dstY, tileW, dstH);
      }
      ctx.restore();
    }
  };

  const topCorniceH = Math.round(175 * ry);
  const midStartY = Math.round(860 * ry);
  const midSrcH = Math.round(1040 * ry);
  const midDstH = Math.round(1775 * ry * sy);
  const dadoStartY = Math.round(1950 * ry);

  // Top cornice
  tileBand(moldColX, moldColW, 0, topCorniceH, 0, Math.round(topCorniceH * sy));
  // Upper + middle clean marble field
  tileBand(cleanColX, cleanColW, midStartY, midSrcH, Math.round(topCorniceH * sy), midDstH);
  // Egg-and-dart + lower veined dado
  tileBand(moldColX, moldColW, dadoStartY, fullH - dadoStartY, Math.round(dadoStartY * sy), outH - Math.round(dadoStartY * sy));

  // Subtle recess darkening so the inner panel sits naturally behind the raised acanthus frame
  ctx.fillStyle = "rgba(4, 10, 12, 0.30)";
  ctx.fillRect(innerStart, 0, innerW, outH);

  // Subtle inner vertical bevel shadow along the center seam
  const seamGrad = isLeft
    ? ctx.createLinearGradient(innerEnd - 34, 0, innerEnd, 0)
    : ctx.createLinearGradient(innerStart, 0, innerStart + 34, 0);
  if (isLeft) {
    seamGrad.addColorStop(0, "rgba(0, 6, 8, 0)");
    seamGrad.addColorStop(0.65, "rgba(0, 6, 8, 0.35)");
    seamGrad.addColorStop(1, "rgba(0, 6, 8, 0.78)");
  } else {
    seamGrad.addColorStop(0, "rgba(0, 6, 8, 0.78)");
    seamGrad.addColorStop(0.35, "rgba(0, 6, 8, 0.35)");
    seamGrad.addColorStop(1, "rgba(0, 6, 8, 0)");
  }
  ctx.fillStyle = seamGrad;
  ctx.fillRect(innerStart, 0, innerW, outH);
  ctx.restore();

  // 2. Soft contact shadow cast by the raised door frame and marble hands onto the recessed leaf
  if (!isMobile) {
    ctx.save();
    ctx.shadowColor = "rgba(0, 5, 7, 0.72)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetX = isLeft ? 5 : -5;
    ctx.shadowOffsetY = 6;
    ctx.drawImage(img, srcX0, 0, srcHalfW, fullH, 0, 0, outW, outH);
    ctx.restore();
  }

  // 3. Sharp foreground carved door + gripping marble hand
  ctx.drawImage(img, srcX0, 0, srcHalfW, fullH, 0, 0, outW, outH);

  // 4. Keep a clean razor-thin center seam margin transparent so the temple glow peeks through
  ctx.clearRect(isLeft ? outW - seamMargin : 0, 0, seamMargin, outH);

  return canvas;
}
