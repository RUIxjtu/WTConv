"""Train and measure single layers on a synthetic Gaussian filtering task."""
from pathlib import Path
from time import perf_counter
from statistics import median, mean, stdev
import json
import torch
import torch.nn.functional as F
from wtconv import WTConv2d

torch.set_num_threads(2)
torch.use_deterministic_algorithms(True)
SEEDS = [11, 23, 37]
STEPS = 600
# Compare only the interior. At L=3, a pixel can depend on a block up to 15 px away.
def center(x):
    return x[..., 16:-16, 16:-16]

t = torch.arange(-6, 7).float()
g = torch.exp(-t.square() / 18)
kernel = torch.outer(g, g)[None, None] / g.sum()**2
def target(x):
    return F.conv2d(x, kernel, padding=6)

def sample(seed, n, size):
    return torch.randn(n, 1, size, size, generator=torch.Generator().manual_seed(seed))

test = sample(9876, 64, 72)
truth = center(target(test))

def measure(k, depth, seed):
    torch.manual_seed(seed)
    layer = (WTConv2d(1, 1, kernel_size=k, wt_levels=depth) if depth
             else torch.nn.Conv2d(1, 1, k, padding='same'))
    n = sum(p.numel() for p in layer.parameters() if p.requires_grad)
    assert n == (4*depth+1)*(k*k+1)+1 if depth else n == k*k+1
    assert layer(torch.zeros(1,1,43,45)).shape[-2:] == (43,45)
    opt = torch.optim.Adam(layer.parameters(), lr=0.015)
    sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, STEPS, eta_min=0.0003)
    # Paired training batches with independent RNG. Exclude incomplete target kernels.
    gen = torch.Generator().manual_seed(seed+1000)
    for _ in range(STEPS):
        x = torch.randn(4,1,48,48, generator=gen)
        opt.zero_grad()
        loss = F.mse_loss(center(layer(x)), center(target(x)))
        loss.backward()
        opt.step()
        sched.step()
    layer.eval()
    x = torch.zeros(1,1,64,64, requires_grad=True)
    grad, = torch.autograd.grad(layer(x)[0,0,32,32], x)
    grad = grad[0,0].abs()
    assert (grad>0).sum().item() == (k*2**depth)**2
    with torch.no_grad():
        out = layer(test)
        nmse = ((center(out)-truth).square().mean()/truth.square().mean()).item()
        errors = []
        for d in range(9):
            actual = center(layer(test.roll(d,3)))
            expected = center(out.roll(d,3))
            errors.append(float((actual-expected).norm()/expected.norm()))
        assert errors[2**depth] < 1e-5
        if seed == SEEDS[0]:
            z = sample(80, 1, 224)
            for _ in range(20):
                layer(z)
            times=[]
            for _ in range(7):
                start=perf_counter()
                for _ in range(50):
                    layer(z)
                times.append((perf_counter()-start)*1000/50)
            ms=median(times)
        else:
            ms=None
    return dict(params=n,nmse=nmse,shifts=errors,gradient=grad[16:48,16:48], ms=ms)

def main():
    print(torch.__version__, 'MPS', torch.backends.mps.is_available(), flush=True)
    rows=[]
    for k,depth in [(3,0),(7,0),(13,0),(3,1),(3,2),(3,3)]:
        runs=[measure(k,depth,s) for s in SEEDS]
        grad=torch.stack([r.pop('gradient') for r in runs]).mean(0)
        scores=[r['nmse'] for r in runs]
        row=dict(k=k,depth=depth,params=runs[0]['params'],ms=runs[0]['ms'],
                 nmse=mean(scores),sd=stdev(scores),
                 shifts=[mean(v) for v in zip(*(r['shifts'] for r in runs))])
        print(row,flush=True)
        row['gradient']=[round(float(v),9) for v in grad.flatten()]
        row['runs']=runs
        rows.append(row)
    payload = dict(seeds=SEEDS, steps=STEPS, torch=torch.__version__, rows=rows)
    path=Path(__file__).resolve().parents[1]/'assets'/'results.js'
    path.parent.mkdir(exist_ok=True)
    path.write_text('window.WT_DATA = '+json.dumps(payload,allow_nan=False)+';\n')

if __name__=='__main__':
    main()
