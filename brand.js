(() => {
  const group = document.querySelector('.chain g');
  const [white, green, link] = group.children;
  const pi = Math.PI, tau = 2*pi;
  const clamp = x => Math.min(1,Math.max(0,x));
  const smooth = x => (x=clamp(x), x*x*(3-2*x));
  // Original SVG, with the central cubic split at t=.5 (de Casteljau).
  const mid = (a,b) => a.map((x,i)=>(x+b[i])/2);
  const a=[136,107], b=[164,79], c=[201,42], d=[258,99], e=[221,136], f=[193,164];
  const l=mid(b,c), r=mid(d,e), m=mid(c,d), u=mid(l,m), v=mid(m,r);
  const third=(p,q)=>p.map((x,i)=>(2*x+q[i])/3);
  const magnet=[a, third(a,b),third(b,a),b, l,u,mid(u,v), v,r,e, third(e,f),third(f,e),f];
  // Four matching cubic spans, including the two initially straight arms.
  function arc(angle, length) {
    const step=length/4, k=4/3*Math.tan(step/4);
    const points=[];
    for(let i=0;i<=4;i++){
      const t=angle+(i-2)*step, x=88*Math.cos(t), y=88*Math.sin(t);
      if(i) points.push([150+x+k*y,150+y-k*x]);
      points.push([150+x,150+y]);
      if(i<4) points.push([150+x-k*y,150+y+k*x]);
    }
    return points;
  }
  function draw({bend=0, gap=0, bar=1, angle=0, stretch=0, scale=1}={}) {
    [white,green].forEach((path,i)=>{
      const sign=i?-1:1;
      const ring=arc(angle-pi/4, pi-.56+sign*stretch);
      const coords=magnet.map(([x,y],j)=>{
        const [p,q]=ring[j];
        return [150+sign*((x-150+gap)*(1-bend)+(p-150)*bend),
                150+sign*((y-150-gap)*(1-bend)+(q-150)*bend)].join(',');
      });
      path.setAttribute('d','M'+coords[0]+' C'+coords.slice(1).join(' '));
    });
    const s=19*bar;
    link.setAttribute('d', 'M'+[150-s,150+s]+' L'+[150+s,150-s]);
    link.setAttribute('stroke-width',23*smooth(bar*3));
    group.setAttribute('transform','translate(150 150) scale('+scale+') translate(-150 -150)');
  }
  function loading(t) {
    // Blend into constant phase velocity across the end of the morph.
    // Integral of smoothstep over [-180,180] ms, with continuous acceleration.
    const x=t-900, z=clamp((x+180)/360);
    const travel=x>=180?x:360*z*z*z*(1-z/2);
    const phase=travel*tau/1500;
    return {gap:10*smooth(t/400),bar:1-smooth(t/350),bend:smooth((t-400)/500),
            angle:phase-.45*Math.sin(phase),
            stretch:1.24*Math.sin(phase)*smooth(travel/340)};
  }

  // Play for 4.5 s, then leave the original mark still for 4.5 s.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame, timer;
  function play() {
    const start = performance.now();
    function tick(now) {
      const t = now - start;
      if (t < 3900) {
        const y = 3900 - t;
        draw(loading(y > 200 ? t : 3900 - y*y*(2-y/200)/200));
      } else if (t < 4500) {
        const end = t - 3900;
        const snap = smooth((end-310)/140);
        const bounce = snap - smooth((end-450)/150);
        draw({bend:1-smooth((end-170)/220), gap:10*(1-snap)-1.6*bounce,
              bar:smooth((end-340)/155), scale:1+.06*bounce});
      } else {
        draw();
        timer = setTimeout(play, 4500);
        return;
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
  function reset() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    draw();
    if (!document.hidden && !reduced.matches) timer = setTimeout(play, 1500);
  }
  document.addEventListener('visibilitychange', reset);
  reduced.addEventListener('change', reset);
  reset();
})();
