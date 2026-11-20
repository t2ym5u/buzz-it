<script>
import qrcode from "qrcode-generator";

let { text, size = 240 } = $props();

const MARGIN = 2; // zone blanche autour du code, en modules

let qr = $derived.by(() => {
	const q = qrcode(0, "M");
	q.addData(text);
	q.make();
	const n = q.getModuleCount();
	let path = "";
	for (let r = 0; r < n; r++) {
		for (let c = 0; c < n; c++) if (q.isDark(r, c)) path += `M${c + MARGIN} ${r + MARGIN}h1v1h-1z`;
	}
	return { path, extent: n + 2 * MARGIN };
});
</script>

<svg
  width={size}
  height={size}
  viewBox={`0 0 ${qr.extent} ${qr.extent}`}
  shape-rendering="crispEdges"
  role="img"
  aria-label={`QR code : ${text}`}
>
  <rect width={qr.extent} height={qr.extent} fill="#fff" />
  <path d={qr.path} fill="#000" />
</svg>
