"""For Apple Silicon, compare CPU and MPS single-layer forward passes."""
import torch
from wtconv import WTConv2d

if not torch.backends.mps.is_available():
    raise SystemExit("This optional check requires an MPS device.")
for depth in (1, 2, 3):
    torch.manual_seed(42)
    layer = WTConv2d(1, 1, kernel_size=3, wt_levels=depth)
    x = torch.randn(1, 1, 65, 63)
    with torch.no_grad():
        cpu = layer(x)
        gpu = layer.to('mps')(x.to('mps')).cpu()
    torch.testing.assert_close(cpu, gpu, atol=1e-5, rtol=1e-5)
    print(f"L{depth} max absolute difference: {(cpu-gpu).abs().max().item():.3g}")
