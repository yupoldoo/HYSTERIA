const $ = (s) => document.querySelector(s);
const board = $('#previewCanvas'), ctx = board.getContext('2d'), image = $('#artImage');
let bg = '#ffffff', ink = '#ff00fb', imageReady = false;
const modes = ['rain', 'wave', 'mirror'];
let canvasWidth = 1200, canvasHeight = 1800, elapsed = 0, lastFrame = 0, looping = true;

function resizeCanvas() {
  const format = $('#canvasFormat').value;
  $('#customSize').hidden = format !== 'custom';
  const dimensions = format === 'custom'
    ? [$('#canvasWidth').value, $('#canvasHeight').value].map(v => Math.round(Math.max(100, Math.min(2400, Number(v) || 100))))
    : format.split('x').map(Number);
  [canvasWidth, canvasHeight] = dimensions;
  const factor = 900 / Math.max(canvasWidth, canvasHeight);
  board.width = Math.max(1, Math.round(canvasWidth * factor));
  board.height = Math.max(1, Math.round(canvasHeight * factor));
  $('#artboard').style.setProperty('--canvas-ratio', String(canvasWidth / canvasHeight));
  draw(ctx, board.width, board.height, elapsed);
}
$('#canvasFormat').addEventListener('change', resizeCanvas);
['#canvasWidth', '#canvasHeight'].forEach(id => $(id).addEventListener('change', resizeCanvas));

const creatorDialog = $('#creatorDialog');
$('#openCreator').onclick = () => creatorDialog.showModal();
$('#closeCreator').onclick = () => creatorDialog.close();
creatorDialog.addEventListener('click', (event) => {
  if (event.target !== creatorDialog) return;
  const box = creatorDialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) creatorDialog.close();
});

function value(id, fallback) { return Number($(id)?.value ?? fallback); }
function draw(ctx, w, h, t) {
  ctx.clearRect(0, 0, w, h); ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  const density = value('#density', 7), speed = value('#speed', 1), scale = value('#size', 100) / 100;
  const spacing = value('#spacing', 0), mode = $('#animation').value;
  const text = $('#textInput').value.toUpperCase().replace(/\s+/g, '') || 'A';
  const cx = w / 2, cy = h / 2, font = Math.max(12, Math.min(w * .12, h * .065) * scale);
  ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `800 ${font}px Arial, sans-serif`;
  const cols = density, rowStep = font * 1.45 + spacing, rows = Math.max(7, Math.floor(h / rowStep)), period = h + font * 2;
  let k = 0;
  for (let col = 0; col < cols; col++) {
    for (let row = 0; row < rows; row++, k++) {
      const ch = text[k % text.length];
      let x = (col + .5) * w / cols, y = 0, rot = 0, alpha = 1;
      if (mode === 'rain') {
        y = ((row * rowStep + t * 105 * speed + col * font * .8) % period) - font;
      } else if (mode === 'wave') {
        y = (row + .5) * h / rows + Math.sin(col * .8 + t * 2.2 * speed + row * .11) * h * .075;
        x += Math.sin(row * .33 + t * 1.5 * speed) * w * .025;
      } else {
        const u = (row - (rows - 1) / 2) / ((rows - 1) / 2);
        const pinch = Math.abs(u);
        x = cx + Math.sin(t * 1.7 * speed + row * .19 + col * .23) * w * (.025 + pinch * .31);
        y = cy + u * h * .47;
        rot = Math.sin(t * 2 * speed + row * .2 + col * .15) * .17;
        alpha = .45 + pinch * .55;
      }
      ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.rotate(rot);
      if (imageReady) {
        const iw = Math.max(10, font * .9), ih = iw * image.naturalHeight / image.naturalWidth;
        ctx.drawImage(image, -iw / 2, -ih / 2, iw, ih);
      } else {
        ctx.fillText(ch, 0, 0, font + spacing);
      }
      ctx.restore();
    }
  }
}
function animate(now) {
  if (!lastFrame) lastFrame = now;
  if (board.dataset.paused !== 'yes') {
    elapsed += Math.min(.1, (now - lastFrame) / 1000);
    if (looping) elapsed %= 3;
    if (!looping && elapsed >= 3) { elapsed = 3; board.dataset.paused = 'yes'; $('#playBtn').textContent = '▶'; $('#playBtn').setAttribute('aria-label', 'Play'); }
  }
  draw(ctx, board.width, board.height, elapsed);
  lastFrame = now; requestAnimationFrame(animate);
}
resizeCanvas(); requestAnimationFrame(animate);

$('#textInput').addEventListener('input', () => { imageReady = false; image.hidden = true; $('#fileStatus').textContent = 'Text layer'; });
$('#fileInput').addEventListener('change', (e) => {
  const f = e.target.files[0]; if (!f) return;
  image.onload = () => { imageReady = true; image.hidden = true; $('#fileStatus').textContent = f.name; };
  image.onerror = () => { imageReady = false; $('#fileStatus').textContent = 'Could not load artwork'; };
  image.src = URL.createObjectURL(f);
});
$('#removeImage').onclick = () => { imageReady = false; image.removeAttribute('src'); $('#fileInput').value = ''; $('#fileStatus').textContent = 'Text layer'; };
$('#speed').addEventListener('input', e => $('#speedVal').textContent = `${Number(e.target.value).toFixed(1)}×`);
$('#size').addEventListener('input', e => $('#sizeVal').textContent = `${e.target.value}%`);
$('#spacing').addEventListener('input', e => $('#spacingVal').textContent = e.target.value);
$('#density').addEventListener('input', e => $('#densityVal').textContent = e.target.value);
function setColor(kind, color) {
  if (kind === 'bg') { bg = color; $('.artboard').style.background = color; }
  else ink = color;
  document.querySelectorAll(kind === 'bg' ? '#bgSwatches .color' : '#textSwatches .color').forEach(b => b.classList.toggle('active', b.dataset.color === color));
}
document.querySelectorAll('#bgSwatches .color[data-color]').forEach(b => b.onclick = () => setColor('bg', b.dataset.color));
document.querySelectorAll('#textSwatches .color[data-color]').forEach(b => b.onclick = () => setColor('text', b.dataset.color));
$('#customBg').onclick = () => $('#bgPicker').click(); $('#customText').onclick = () => $('#textPicker').click();
$('#bgPicker').oninput = e => setColor('bg', e.target.value); $('#textPicker').oninput = e => setColor('text', e.target.value);
let zoom = 100; $('#zoomIn').onclick = () => { zoom = Math.min(140, zoom + 10); $('.artboard').style.transform = `scale(${zoom / 100})`; $('#zoomLabel').textContent = `${zoom}%`; };
$('#zoomOut').onclick = () => { zoom = Math.max(60, zoom - 10); $('.artboard').style.transform = `scale(${zoom / 100})`; $('#zoomLabel').textContent = `${zoom}%`; };
$('#fullscreen').onclick = () => $('.artboard').requestFullscreen?.();
$('#loop').onclick = () => { looping = !looping; $('#loop').textContent = looping ? '∞  Loop' : '↻  Once'; if (looping && elapsed >= 3) elapsed = 0; };
$('#playBtn').onclick = () => {
  const resume = board.dataset.paused === 'yes';
  if (resume && !looping && elapsed >= 3) elapsed = 0;
  board.dataset.paused = resume ? 'no' : 'yes';
  $('#playBtn').textContent = resume ? 'Ⅱ' : '▶';
  $('#playBtn').setAttribute('aria-label', resume ? 'Pause' : 'Play');
};
const baseDraw = draw;
function sampleFrame(c, t) { baseDraw(c.getContext('2d'), c.width, c.height, t); }
$('#pngBtn').onclick = () => { const c = document.createElement('canvas'); c.width = canvasWidth; c.height = canvasHeight; sampleFrame(c, elapsed); c.toBlob(b => save(b, 'hysteria.png'), 'image/png'); };
let exportUrl = '';
function save(blob, name) {
  if (!blob) { $('#exportStatus').textContent = 'Export failed. Please try again.'; return; }
  const previous = exportUrl;
  exportUrl = URL.createObjectURL(blob);
  const link = $('#downloadReady'), preview = $('#gifResultPreview');
  link.href = exportUrl; link.download = name; link.textContent = `Download ${name}`; link.hidden = false;
  preview.hidden = !name.endsWith('.gif');
  if (preview.hidden) preview.removeAttribute('src'); else preview.src = exportUrl;
  $('#exportStatus').textContent = 'File ready. Use the download link if the download did not start.';
  link.click();
  if (previous) setTimeout(() => URL.revokeObjectURL(previous), 60000);
}

// GIF LZW stream uses clear codes before the 9-bit dictionary fills. This keeps
// encoder/decoder code widths in sync across browsers and preserves all frames.
function encodeGif(frames, w, h, delay) {
  const out = [], byte = n => out.push(n & 255), word = n => { byte(n); byte(n >> 8); }, ascii = s => [...s].forEach(c => byte(c.charCodeAt(0)));
  ascii('GIF89a'); word(w); word(h); byte(0xF7); byte(0); byte(0);
  for (let i=0;i<256;i++) { byte(Math.round(((i>>5)&7)*255/7)); byte(Math.round(((i>>2)&7)*255/7)); byte(Math.round((i&3)*255/3)); }
  if (looping) { byte(0x21); byte(0xff); byte(0x0b); ascii('NETSCAPE2.0'); byte(3); byte(1); word(0); byte(0); }
  for (const rgba of frames) {
    byte(0x21);byte(0xF9);byte(4);byte(0x04);word(delay);byte(0);byte(0);
    byte(0x2C);word(0);word(0);word(w);word(h);byte(0);byte(8);
    const data=[]; let acc=0,bits=0,run=0;
    const emit=code=>{acc|=code<<bits;bits+=9;while(bits>=8){data.push(acc&255);acc>>=8;bits-=8;}};
    emit(256);
    for(let i=0;i<rgba.length;i+=4){const idx=((rgba[i]>>5)<<5)|((rgba[i+1]>>5)<<2)|(rgba[i+2]>>6);emit(idx);if(++run>=200){emit(256);run=0;}}
    emit(257);if(bits)data.push(acc&255);
    for(let i=0;i<data.length;i+=255){const n=Math.min(255,data.length-i);byte(n);for(let j=0;j<n;j++)byte(data[i+j]);}byte(0);
  }
  byte(0x3B); return new Blob([new Uint8Array(out)],{type:'image/gif'});
}
$('#gifBtn').onclick = async () => {
  const btn=$('#gifBtn');btn.disabled=true;btn.textContent='Rendering…';
  $('#exportStatus').textContent = 'Rendering GIF…'; $('#downloadReady').hidden = true; $('#gifResultPreview').hidden = true;
  try { const factor=Math.min(1,540/Math.max(canvasWidth,canvasHeight)), frames=[],w=Math.max(1,Math.round(canvasWidth*factor)),h=Math.max(1,Math.round(canvasHeight*factor)),n=25;
    for(let i=0;i<n;i++){const c=document.createElement('canvas');c.width=w;c.height=h;sampleFrame(c,i*.12);frames.push(c.getContext('2d').getImageData(0,0,w,h).data);await new Promise(r=>setTimeout(r,0));}
    save(encodeGif(frames,w,h,12),'hysteria.gif');
  } catch(err) { console.error(err); $('#exportStatus').textContent = 'GIF export failed. Try removing the uploaded artwork and export again.'; }
  finally { btn.disabled=false;btn.textContent='GIF ↓'; }
};
