(function () {
  let e = document.createElement(`link`).relList;
  if (e && e.supports && e.supports(`modulepreload`)) return;
  for (let e of document.querySelectorAll(`link[rel="modulepreload"]`)) n(e);
  new MutationObserver((e) => {
    for (let t of e)
      if (t.type === `childList`)
        for (let e of t.addedNodes)
          e.tagName === `LINK` && e.rel === `modulepreload` && n(e);
  }).observe(document, { childList: !0, subtree: !0 });
  function t(e) {
    let t = {};
    return (
      e.integrity && (t.integrity = e.integrity),
      e.referrerPolicy && (t.referrerPolicy = e.referrerPolicy),
      e.crossOrigin === `use-credentials`
        ? (t.credentials = `include`)
        : e.crossOrigin === `anonymous`
          ? (t.credentials = `omit`)
          : (t.credentials = `same-origin`),
      t
    );
  }
  function n(e) {
    if (e.ep) return;
    e.ep = !0;
    let n = t(e);
    fetch(e.href, n);
  }
})();
var e = Array.isArray,
  t = Array.prototype.indexOf,
  n = Array.prototype.includes,
  r = Array.from,
  i = Object.defineProperty,
  a = Object.getOwnPropertyDescriptor,
  o = Object.getOwnPropertyDescriptors,
  s = Object.prototype,
  c = Array.prototype,
  l = Object.getPrototypeOf,
  u = Object.isExtensible,
  d = () => {};
function f(e) {
  for (var t = 0; t < e.length; t++) e[t]();
}
function p() {
  var e, t;
  return {
    promise: new Promise((n, r) => {
      ((e = n), (t = r));
    }),
    resolve: e,
    reject: t,
  };
}
var m = 1024,
  h = 2048,
  g = 4096,
  _ = 8192,
  ee = 16384,
  v = 32768,
  te = 1 << 25,
  y = 65536,
  b = 1 << 19,
  ne = 1 << 20,
  x = 65536,
  re = 1 << 21,
  ie = 1 << 22,
  ae = 1 << 23,
  oe = Symbol(`$state`),
  se = Symbol(``),
  ce = Symbol(`attributes`),
  le = Symbol(`class`),
  ue = Symbol(`style`),
  de = Symbol(`text`),
  fe = Symbol(`form reset`),
  pe = new (class extends Error {
    name = `StaleReactionError`;
    message =
      "The reaction that called `getAbortSignal()` was re-run or destroyed";
  })(),
  me =
    !!globalThis.document?.contentType &&
    globalThis.document.contentType.includes(`xml`);
function he() {
  throw Error(`https://svelte.dev/e/async_derived_orphan`);
}
function ge(e) {
  throw Error(`https://svelte.dev/e/effect_in_teardown`);
}
function _e() {
  throw Error(`https://svelte.dev/e/effect_in_unowned_derived`);
}
function ve(e) {
  throw Error(`https://svelte.dev/e/effect_orphan`);
}
function ye() {
  throw Error(`https://svelte.dev/e/effect_update_depth_exceeded`);
}
function be() {
  throw Error(`https://svelte.dev/e/state_descriptors_fixed`);
}
function xe() {
  throw Error(`https://svelte.dev/e/state_prototype_fixed`);
}
function Se() {
  throw Error(`https://svelte.dev/e/state_unsafe_mutation`);
}
function Ce() {
  throw Error(`https://svelte.dev/e/svelte_boundary_reset_onerror`);
}
var we = {},
  S = Symbol(`uninitialized`),
  Te = `http://www.w3.org/1999/xhtml`;
function Ee() {
  console.warn(`https://svelte.dev/e/derived_inert`);
}
function De(e) {
  console.warn(`https://svelte.dev/e/hydration_mismatch`);
}
function Oe() {
  console.warn(`https://svelte.dev/e/svelte_boundary_reset_noop`);
}
var C = !1;
function ke(e) {
  C = e;
}
var w;
function T(e) {
  if (e === null) throw (De(), we);
  return (w = e);
}
function Ae() {
  return T(Qt(w));
}
function E(e) {
  if (C) {
    if (Qt(w) !== null) throw (De(), we);
    w = e;
  }
}
function je(e = 1) {
  if (C) {
    for (var t = e, n = w; t--; ) n = Qt(n);
    w = n;
  }
}
function Me(e = !0) {
  for (var t = 0, n = w; ; ) {
    if (n.nodeType === 8) {
      var r = n.data;
      if (r === `]`) {
        if (t === 0) return n;
        --t;
      } else
        (r === `[` ||
          r === `[!` ||
          (r[0] === `[` && !isNaN(Number(r.slice(1))))) &&
          (t += 1);
    }
    var i = Qt(n);
    (e && n.remove(), (n = i));
  }
}
function Ne(e) {
  if (!e || e.nodeType !== 8) throw (De(), we);
  return e.data;
}
function Pe(e) {
  return e === this.v;
}
function Fe(e, t) {
  return e == e
    ? e !== t || (typeof e == `object` && !!e) || typeof e == `function`
    : t == t;
}
function Ie(e) {
  return !Fe(e, this.v);
}
var D = !1,
  Le = !1;
function Re() {
  Le = !0;
}
var O = null;
function ze(e) {
  O = e;
}
function Be(e, t = !1, n) {
  O = {
    p: O,
    i: !1,
    c: null,
    e: null,
    s: e,
    x: null,
    r: H,
    l: Le && !t ? { s: null, u: null, $: [] } : null,
  };
}
function Ve(e) {
  var t = O,
    n = t.e;
  if (n !== null) {
    t.e = null;
    for (var r of n) mn(r);
  }
  return (e !== void 0 && (t.x = e), (t.i = !0), (O = t.p), e ?? {});
}
function He() {
  return !Le || (O !== null && O.l === null);
}
var Ue = [];
function We() {
  var e = Ue;
  ((Ue = []), f(e));
}
function Ge(e) {
  if (Ue.length === 0 && !St) {
    var t = Ue;
    queueMicrotask(() => {
      t === Ue && We();
    });
  }
  Ue.push(e);
}
function Ke() {
  for (; Ue.length > 0; ) We();
}
function qe(e) {
  var t = H;
  if (t === null) return ((z.f |= ae), e);
  if (!(t.f & 32768) && !(t.f & 4)) throw e;
  Je(e, t);
}
function Je(e, t) {
  if (!(t !== null && t.f & 16384)) {
    for (; t !== null; ) {
      if (t.f & 128) {
        if (!(t.f & 32768)) throw e;
        try {
          t.b.error(e);
          return;
        } catch (t) {
          e = t;
        }
      }
      t = t.parent;
    }
    throw e;
  }
}
var Ye = ~(h | g | m);
function k(e, t) {
  e.f = (e.f & Ye) | t;
}
function Xe(e) {
  e.f & 512 || e.deps === null ? k(e, m) : k(e, g);
}
function Ze(e) {
  if (e !== null)
    for (let t of e) !(t.f & 2) || !(t.f & 65536) || ((t.f ^= x), Ze(t.deps));
}
function Qe(e, t, n) {
  (e.f & 2048 ? t.add(e) : e.f & 4096 && n.add(e), Ze(e.deps), k(e, m));
}
var $e = !1;
function et(e) {
  let t = 0,
    n = Bt(0),
    r;
  return () => {
    dn() &&
      (K(n),
      _n(
        () => (
          t === 0 && (r = $n(() => e(() => Ut(n)))),
          (t += 1),
          () => {
            Ge(() => {
              (--t, t === 0 && (r?.(), (r = void 0), Ut(n)));
            });
          }
        ),
      ));
  };
}
var tt = y | b;
function nt(e, t, n, r) {
  new rt(e, t, n, r);
}
var rt = class {
  parent;
  is_pending = !1;
  transform_error;
  #e;
  #t = C ? w : null;
  #n;
  #r;
  #i;
  #a = null;
  #o = null;
  #s = null;
  #c = null;
  #l = 0;
  #u = 0;
  #d = !1;
  #f = new Set();
  #p = new Set();
  #m = null;
  #h = et(
    () => (
      (this.#m = Bt(this.#l)),
      () => {
        this.#m = null;
      }
    ),
  );
  constructor(e, t, n, r) {
    ((this.#e = e),
      (this.#n = t),
      (this.#r = (e) => {
        var t = H;
        ((t.b = this), (t.f |= 128), n(e));
      }),
      (this.parent = H.b),
      (this.transform_error = r ?? this.parent?.transform_error ?? ((e) => e)),
      (this.#i = yn(() => {
        if (C) {
          let e = this.#t;
          Ae();
          let t = e.data === `[!`;
          if (e.data.startsWith(`[?`)) {
            let t = JSON.parse(e.data.slice(2));
            this.#_(t);
          } else t ? this.#v() : this.#g();
        } else this.#y();
      }, tt)),
      C && (this.#e = w));
  }
  #g() {
    try {
      this.#a = bn(() => this.#r(this.#e));
    } catch (e) {
      this.error(e);
    }
  }
  #_(e) {
    let t = this.#n.failed;
    t &&
      (this.#s = bn(() => {
        t(
          this.#e,
          () => e,
          () => () => {},
        );
      }));
  }
  #v() {
    let e = this.#n.pending;
    e &&
      ((this.is_pending = !0),
      (this.#o = bn(() => e(this.#e))),
      Ge(() => {
        var e = (this.#c = document.createDocumentFragment()),
          t = Xt();
        (e.append(t),
          (this.#a = this.#x(() => bn(() => this.#r(t)))),
          this.#u === 0 &&
            (this.#e.before(e),
            (this.#c = null),
            En(this.#o, () => {
              this.#o = null;
            }),
            this.#b(A)));
      }));
  }
  #y() {
    try {
      if (
        ((this.is_pending = this.has_pending_snippet()),
        (this.#u = 0),
        (this.#l = 0),
        (this.#a = bn(() => {
          this.#r(this.#e);
        })),
        this.#u > 0)
      ) {
        var e = (this.#c = document.createDocumentFragment());
        An(this.#a, e);
        let t = this.#n.pending;
        this.#o = bn(() => t(this.#e));
      } else this.#b(A);
    } catch (e) {
      this.error(e);
    }
  }
  #b(e) {
    ((this.is_pending = !1), e.transfer_effects(this.#f, this.#p));
  }
  defer_effect(e) {
    Qe(e, this.#f, this.#p);
  }
  is_rendered() {
    return !this.is_pending && (!this.parent || this.parent.is_rendered());
  }
  has_pending_snippet() {
    return !!this.#n.pending;
  }
  #x(e) {
    var t = H,
      n = z,
      r = O;
    (Fn(this.#i), V(this.#i), ze(this.#i.ctx));
    try {
      return (Ot.ensure(), e());
    } catch (e) {
      return (qe(e), null);
    } finally {
      (Fn(t), V(n), ze(r));
    }
  }
  #S(e, t) {
    if (!this.has_pending_snippet()) {
      this.parent && this.parent.#S(e, t);
      return;
    }
    ((this.#u += e),
      this.#u === 0 &&
        (this.#b(t),
        this.#o &&
          En(this.#o, () => {
            this.#o = null;
          }),
        (this.#c &&= (this.#e.before(this.#c), null))));
  }
  update_pending_count(e, t) {
    (this.#S(e, t),
      (this.#l += e),
      !(!this.#m || this.#d) &&
        ((this.#d = !0),
        Ge(() => {
          ((this.#d = !1), this.#m && Vt(this.#m, this.#l));
        })));
  }
  get_effect_pending() {
    return (this.#h(), K(this.#m));
  }
  error(e) {
    if (!this.#n.onerror && !this.#n.failed) throw e;
    A?.is_fork
      ? (this.#a && A.skip_effect(this.#a),
        this.#o && A.skip_effect(this.#o),
        this.#s && A.skip_effect(this.#s),
        A.oncommit(() => {
          this.#C(e);
        }))
      : this.#C(e);
  }
  #C(e) {
    ((this.#a &&= (R(this.#a), null)),
      (this.#o &&= (R(this.#o), null)),
      (this.#s &&= (R(this.#s), null)),
      C && (T(this.#t), je(), T(Me())));
    var t = this.#n.onerror;
    let n = this.#n.failed;
    var r = !1,
      i = !1;
    let a = () => {
        if (r) {
          Oe();
          return;
        }
        ((r = !0),
          i && Ce(),
          this.#s !== null &&
            En(this.#s, () => {
              this.#s = null;
            }),
          this.#x(() => {
            this.#y();
          }));
      },
      o = (e) => {
        try {
          ((i = !0), t?.(e, a), (i = !1));
        } catch (e) {
          Je(e, this.#i && this.#i.parent);
        }
        n &&
          (this.#s = this.#x(() => {
            try {
              return bn(() => {
                var t = H;
                ((t.b = this),
                  (t.f |= 128),
                  n(
                    this.#e,
                    () => e,
                    () => a,
                  ));
              });
            } catch (e) {
              return (Je(e, this.#i.parent), null);
            }
          }));
      };
    Ge(() => {
      var t;
      try {
        t = this.transform_error(e);
      } catch (e) {
        Je(e, this.#i && this.#i.parent);
        return;
      }
      typeof t == `object` && t && typeof t.then == `function`
        ? t.then(o, (e) => Je(e, this.#i && this.#i.parent))
        : o(t);
    });
  }
};
function it(e, t, n, r) {
  let i = He() ? ct : ft;
  var a = e.filter((e) => !e.settled),
    o = t.map(i);
  if (n.length === 0 && a.length === 0) {
    r(o);
    return;
  }
  var s = H,
    c = at(),
    l =
      a.length === 1
        ? a[0].promise
        : a.length > 1
          ? Promise.all(a.map((e) => e.promise))
          : null;
  function u(e) {
    if (!(s.f & 16384)) {
      c();
      try {
        r([...o, ...e]);
      } catch (e) {
        Je(e, s);
      }
      ot();
    }
  }
  var d = st();
  if (n.length === 0) {
    l.then(() => u([])).finally(d);
    return;
  }
  function f() {
    Promise.all(n.map((e) => ut(e)))
      .then(u)
      .catch((e) => Je(e, s))
      .finally(d);
  }
  l
    ? l.then(() => {
        (c(), f(), ot());
      })
    : f();
}
function at() {
  var e = H,
    t = z,
    n = O,
    r = A;
  return function (i = !0) {
    (Fn(e), V(t), ze(n), i && !(e.f & 16384) && (r?.activate(), r?.apply()));
  };
}
function ot(e = !0) {
  (Fn(null), V(null), ze(null), e && A?.deactivate());
}
function st() {
  var e = H,
    t = e.b,
    n = A,
    r = !!t?.is_rendered();
  return (
    t?.update_pending_count(1, n),
    n.increment(r, e),
    () => {
      (t?.update_pending_count(-1, n), n.decrement(r, e));
    }
  );
}
function ct(e) {
  var t = 2 | h;
  return (
    H !== null && (H.f |= b),
    {
      ctx: O,
      deps: null,
      effects: null,
      equals: Pe,
      f: t,
      fn: e,
      reactions: null,
      rv: 0,
      v: S,
      wv: 0,
      parent: H,
      ac: null,
    }
  );
}
var lt = Symbol(`obsolete`);
function ut(e, t, n) {
  let r = H;
  r === null && he();
  var i = void 0,
    a = Bt(S),
    o = !z,
    s = new Set();
  return (
    gn(() => {
      var t = H,
        n = p();
      i = n.promise;
      try {
        Promise.resolve(e())
          .then(n.resolve, (e) => {
            e !== pe && n.reject(e);
          })
          .finally(ot);
      } catch (e) {
        (n.reject(e), ot());
      }
      var c = A;
      if (o) {
        if (t.f & 32768) var l = st();
        if (r.b?.is_rendered()) c.async_deriveds.get(t)?.reject(lt);
        else for (let e of s.values()) e.reject(lt);
        (s.add(n), c.async_deriveds.set(t, n));
      }
      let u = (e, t = void 0) => {
        (l?.(),
          s.delete(n),
          t !== lt &&
            (c.activate(),
            t
              ? ((a.f |= ae), Vt(a, t))
              : (a.f & 8388608 && (a.f ^= ae), Vt(a, e)),
            c.deactivate()));
      };
      n.promise.then(u, (e) => u(null, e || `unknown`));
    }),
    fn(() => {
      for (let e of s) e.reject(lt);
    }),
    new Promise((e) => {
      function t(n) {
        function r() {
          n === i ? e(a) : t(i);
        }
        n.then(r, r);
      }
      t(i);
    })
  );
}
function dt(e) {
  let t = ct(e);
  return (D || Ln(t), t);
}
function ft(e) {
  let t = ct(e);
  return ((t.equals = Ie), t);
}
function pt(e) {
  var t = e.effects;
  if (t !== null) {
    e.effects = null;
    for (var n = 0; n < t.length; n += 1) R(t[n]);
  }
}
function mt(e) {
  var t,
    n = H,
    r = e.parent;
  if (!Nn && r !== null && e.v !== S && r.f & 24576) return (Ee(), e.v);
  Fn(r);
  try {
    ((e.f &= ~x), pt(e), (t = Kn(e)));
  } finally {
    Fn(n);
  }
  return t;
}
function ht(e) {
  var t = mt(e);
  if (
    !e.equals(t) &&
    ((e.wv = Un()),
    (!A?.is_fork || e.deps === null) &&
      (A === null ? (e.v = t) : (A.capture(e, t, !0), bt?.capture(e, t, !0)),
      e.deps === null))
  ) {
    k(e, m);
    return;
  }
  Nn || (j === null ? Xe(e) : (dn() || A?.is_fork) && j.set(e, t));
}
function gt(e) {
  if (e.effects !== null)
    for (let t of e.effects)
      (t.teardown || t.ac) &&
        (t.teardown?.(),
        t.ac?.abort(pe),
        t.fn !== null && (t.teardown = d),
        (t.ac = null),
        Jn(t, 0),
        Sn(t));
}
function _t(e) {
  if (e.effects !== null)
    for (let t of e.effects) t.teardown && t.fn !== null && Yn(t);
}
var vt = null,
  yt = null,
  A = null,
  bt = null,
  j = null,
  xt = null,
  St = !1,
  Ct = !1,
  wt = null,
  Tt = null,
  Et = 0,
  Dt = 1,
  Ot = class e {
    id = Dt++;
    #e = !1;
    linked = !0;
    #t = null;
    #n = null;
    async_deriveds = new Map();
    current = new Map();
    previous = new Map();
    #r = new Set();
    #i = new Set();
    #a = 0;
    #o = new Map();
    #s = null;
    #c = [];
    #l = [];
    #u = new Set();
    #d = new Set();
    #f = new Map();
    #p = new Set();
    is_fork = !1;
    #m = !1;
    constructor() {
      (yt === null ? (vt = yt = this) : ((yt.#n = this), (this.#t = yt)),
        (yt = this));
    }
    #h() {
      if (this.is_fork) return !0;
      for (let n of this.#o.keys()) {
        for (var e = n, t = !1; e.parent !== null; ) {
          if (this.#f.has(e)) {
            t = !0;
            break;
          }
          e = e.parent;
        }
        if (!t) return !0;
      }
      return !1;
    }
    skip_effect(e) {
      (this.#f.has(e) || this.#f.set(e, { d: [], m: [] }), this.#p.delete(e));
    }
    unskip_effect(e, t = (e) => this.schedule(e)) {
      var n = this.#f.get(e);
      if (n) {
        this.#f.delete(e);
        for (var r of n.d) (k(r, h), t(r));
        for (r of n.m) (k(r, g), t(r));
      }
      this.#p.add(e);
    }
    #g() {
      ((this.#e = !0), Et++ > 1e3 && (this.#S(), At()));
      for (let e of this.#u) (this.#d.delete(e), k(e, h), this.schedule(e));
      for (let e of this.#d) (k(e, g), this.schedule(e));
      let t = this.#c;
      ((this.#c = []), this.apply());
      var n = (wt = []),
        r = [],
        i = (Tt = []);
      for (let e of t)
        try {
          this.#_(e, n, r);
        } catch (t) {
          throw (It(e), this.#h() || this.discard(), t);
        }
      if (((A = null), i.length > 0)) {
        var a = e.ensure();
        for (let e of i) a.schedule(e);
      }
      if (((wt = null), (Tt = null), this.#h())) {
        (this.#b(r), this.#b(n));
        for (let [e, t] of this.#f) Ft(e, t);
        i.length > 0 && A.#g();
        return;
      }
      let o = this.#v();
      if (o) {
        (this.#b(r), this.#b(n), o.#y(this));
        return;
      }
      (this.#u.clear(), this.#d.clear());
      for (let e of this.#r) e(this);
      (this.#r.clear(),
        (bt = this),
        jt(r),
        jt(n),
        (bt = null),
        this.#s?.resolve());
      var s = A;
      if (
        (this.#a === 0 &&
          (this.#c.length === 0 || s !== null) &&
          (this.#S(), D && (this.#x(), (A = s))),
        this.#c.length > 0)
      )
        if (s !== null) {
          let e = s;
          e.#c.push(...this.#c.filter((t) => !e.#c.includes(t)));
        } else s = this;
      s !== null && s.#g();
    }
    #_(e, t, n) {
      e.f ^= m;
      for (var r = e.first; r !== null; ) {
        var i = r.f,
          a = (i & 96) != 0;
        if (!((a && i & 1024) || i & 8192 || this.#f.has(r)) && r.fn !== null) {
          a
            ? (r.f ^= m)
            : i & 4
              ? t.push(r)
              : D && i & 16777224
                ? n.push(r)
                : Wn(r) && (i & 16 && this.#d.add(r), Yn(r));
          var o = r.first;
          if (o !== null) {
            r = o;
            continue;
          }
        }
        for (; r !== null; ) {
          var s = r.next;
          if (s !== null) {
            r = s;
            break;
          }
          r = r.parent;
        }
      }
    }
    #v() {
      for (var e = this.#t; e !== null; ) {
        if (!e.is_fork) {
          for (let [t, [, n]] of this.current)
            if (e.current.has(t) && !n) return e;
        }
        e = e.#t;
      }
      return null;
    }
    #y(e) {
      for (let [t, n] of e.current)
        (!this.previous.has(t) &&
          e.previous.has(t) &&
          this.previous.set(t, e.previous.get(t)),
          this.current.set(t, n));
      for (let [t, n] of e.async_deriveds) {
        let e = this.async_deriveds.get(t);
        e && n.promise.then(e.resolve).catch(e.reject);
      }
      (e.async_deriveds.clear(), this.transfer_effects(e.#u, e.#d));
      let t = (e) => {
        var n = e.reactions;
        if (n !== null)
          for (let e of n) {
            var r = e.f;
            if (r & 2) t(e);
            else {
              var i = e;
              r & 4194320 &&
                !this.async_deriveds.has(i) &&
                (this.#d.delete(i), k(i, h), this.schedule(i));
            }
          }
      };
      for (let e of this.current.keys()) t(e);
      (this.oncommit(() => e.discard()), e.#S(), (A = this), this.#g());
    }
    #b(e) {
      for (var t = 0; t < e.length; t += 1) Qe(e[t], this.#u, this.#d);
    }
    capture(e, t, n = !1) {
      (e.v !== S && !this.previous.has(e) && this.previous.set(e, e.v),
        e.f & 8388608 || (this.current.set(e, [t, n]), j?.set(e, t)),
        this.is_fork || (e.v = t));
    }
    activate() {
      A = this;
    }
    deactivate() {
      ((A = null), (j = null));
    }
    flush() {
      try {
        ((Ct = !0), (A = this), this.#g());
      } finally {
        ((Et = 0),
          (xt = null),
          (wt = null),
          (Tt = null),
          (Ct = !1),
          (A = null),
          (j = null),
          Rt.clear());
      }
    }
    discard() {
      for (let e of this.#i) e(this);
      this.#i.clear();
      for (let e of this.async_deriveds.values()) e.reject(lt);
      (this.#S(), this.#s?.resolve());
    }
    register_created_effect(e) {
      this.#l.push(e);
    }
    #x() {
      for (let u = vt; u !== null; u = u.#n) {
        var e = u.id < this.id,
          t = [];
        for (let [r, [i, a]] of this.current) {
          if (u.current.has(r)) {
            var n = u.current.get(r)[0];
            if (e && i !== n) u.current.set(r, [i, a]);
            else continue;
          }
          t.push(r);
        }
        if (e)
          for (let [e, t] of this.async_deriveds) {
            let n = u.async_deriveds.get(e);
            n && t.promise.then(n.resolve).catch(n.reject);
          }
        var r = [...u.current.keys()].filter((e) => !u.current.get(e)[1]);
        if (!(!u.#e || r.length === 0)) {
          var i = r.filter((e) => !this.current.has(e));
          if (i.length === 0) e && u.discard();
          else if (t.length > 0) {
            if (e)
              for (let e of this.#p)
                u.unskip_effect(e, (e) => {
                  e.f & 4194320 ? u.schedule(e) : u.#b([e]);
                });
            u.activate();
            var a = new Set(),
              o = new Map();
            for (var s of t) Mt(s, i, a, o);
            o = new Map();
            var c = [...u.current]
              .filter(([e, t]) => {
                let n = this.current.get(e);
                return n ? n[0] !== t[0] || n[1] !== t[1] : !0;
              })
              .map(([e]) => e);
            if (c.length > 0)
              for (let e of this.#l)
                !(e.f & 155648) &&
                  Nt(e, c, o) &&
                  (e.f & 4194320 ? (k(e, h), u.schedule(e)) : u.#u.add(e));
            if (u.#c.length > 0 && !u.#m) {
              u.apply();
              for (var l of u.#c) u.#_(l, [], []);
              u.#c = [];
            }
            u.deactivate();
          }
        }
      }
    }
    increment(e, t) {
      if (((this.#a += 1), e)) {
        let e = this.#o.get(t) ?? 0;
        this.#o.set(t, e + 1);
      }
    }
    decrement(e, t) {
      if ((--this.#a, e)) {
        let e = this.#o.get(t) ?? 0;
        e === 1 ? this.#o.delete(t) : this.#o.set(t, e - 1);
      }
      this.#m ||
        ((this.#m = !0),
        Ge(() => {
          ((this.#m = !1), this.linked && this.flush());
        }));
    }
    transfer_effects(e, t) {
      for (let t of e) this.#u.add(t);
      for (let e of t) this.#d.add(e);
      (e.clear(), t.clear());
    }
    oncommit(e) {
      this.#r.add(e);
    }
    ondiscard(e) {
      this.#i.add(e);
    }
    settled() {
      return (this.#s ??= p()).promise;
    }
    static ensure() {
      if (A === null) {
        let t = (A = new e());
        !Ct &&
          !St &&
          Ge(() => {
            t.#e || t.flush();
          });
      }
      return A;
    }
    apply() {
      if (!D || (!this.is_fork && this.#t === null && this.#n === null)) {
        j = null;
        return;
      }
      j = new Map();
      for (let [e, [t]] of this.current) j.set(e, t);
      for (let t = vt; t !== null; t = t.#n)
        if (!(t === this || t.is_fork)) {
          var e = !1;
          if (t.id < this.id) {
            for (let [n, [, r]] of t.current)
              if (!r && this.current.has(n)) {
                e = !0;
                break;
              }
          }
          if (!e) for (let [e, n] of t.previous) j.has(e) || j.set(e, n);
        }
    }
    schedule(e) {
      if (((xt = e), e.b?.is_pending && e.f & 16777228 && !(e.f & 32768))) {
        e.b.defer_effect(e);
        return;
      }
      for (var t = e; t.parent !== null; ) {
        t = t.parent;
        var n = t.f;
        if (
          wt !== null &&
          t === H &&
          (D || ((z === null || !(z.f & 2)) && !$e))
        )
          return;
        if (n & 96) {
          if (!(n & 1024)) return;
          t.f ^= m;
        }
      }
      this.#c.push(t);
    }
    #S() {
      if (this.linked) {
        var e = this.#t,
          t = this.#n;
        (e === null ? (vt = t) : (e.#n = t),
          t === null ? (yt = e) : (t.#t = e),
          (this.linked = !1));
      }
    }
  };
function kt(e) {
  var t = St;
  St = !0;
  try {
    var n;
    for (e && (A !== null && !A.is_fork && A.flush(), (n = e())); ; ) {
      if ((Ke(), A === null)) return n;
      A.flush();
    }
  } finally {
    St = t;
  }
}
function At() {
  try {
    ye();
  } catch (e) {
    Je(e, xt);
  }
}
var M = null;
function jt(e) {
  var t = e.length;
  if (t !== 0) {
    for (var n = 0; n < t; ) {
      var r = e[n++];
      if (
        !(r.f & 24576) &&
        Wn(r) &&
        ((M = new Set()),
        Yn(r),
        r.deps === null &&
          r.first === null &&
          r.nodes === null &&
          r.teardown === null &&
          r.ac === null &&
          Tn(r),
        M?.size > 0)
      ) {
        Rt.clear();
        for (let e of M) {
          if (e.f & 24576) continue;
          let t = [e],
            n = e.parent;
          for (; n !== null; )
            (M.has(n) && (M.delete(n), t.push(n)), (n = n.parent));
          for (let e = t.length - 1; e >= 0; e--) {
            let n = t[e];
            n.f & 24576 || Yn(n);
          }
        }
        M.clear();
      }
    }
    M = null;
  }
}
function Mt(e, t, n, r) {
  if (!n.has(e) && (n.add(e), e.reactions !== null))
    for (let i of e.reactions) {
      let e = i.f;
      e & 2
        ? Mt(i, t, n, r)
        : e & 4194320 && !(e & 2048) && Nt(i, t, r) && (k(i, h), Pt(i));
    }
}
function Nt(e, t, r) {
  let i = r.get(e);
  if (i !== void 0) return i;
  if (e.deps !== null)
    for (let i of e.deps) {
      if (n.call(t, i)) return !0;
      if (i.f & 2 && Nt(i, t, r)) return (r.set(i, !0), !0);
    }
  return (r.set(e, !1), !1);
}
function Pt(e) {
  A.schedule(e);
}
function Ft(e, t) {
  if (!(e.f & 32 && e.f & 1024)) {
    (e.f & 2048 ? t.d.push(e) : e.f & 4096 && t.m.push(e), k(e, m));
    for (var n = e.first; n !== null; ) (Ft(n, t), (n = n.next));
  }
}
function It(e) {
  k(e, m);
  for (var t = e.first; t !== null; ) (It(t), (t = t.next));
}
var Lt = new Set(),
  Rt = new Map(),
  zt = !1;
function Bt(e, t) {
  return { f: 0, v: e, reactions: null, equals: Pe, rv: 0, wv: 0 };
}
function N(e, t) {
  let n = Bt(e, t);
  return (Ln(n), n);
}
function P(e, t, n = !1) {
  return (
    z !== null &&
      (!B || z.f & 131072) &&
      He() &&
      z.f & 4325394 &&
      (In === null || !In.has(e)) &&
      Se(),
    Vt(e, n ? F(t) : t, Tt)
  );
}
function Vt(e, t, n = null) {
  if (!e.equals(t)) {
    Rt.set(e, Nn ? t : e.v);
    var r = Ot.ensure();
    if ((r.capture(e, t), e.f & 2)) {
      let t = e;
      (e.f & 2048 && mt(t), j === null && Xe(t));
    }
    ((e.wv = Un()),
      Wt(e, h, n),
      He() &&
        H !== null &&
        H.f & 1024 &&
        !(H.f & 96) &&
        (G === null ? Rn([e]) : G.push(e)),
      !r.is_fork && Lt.size > 0 && !zt && Ht());
  }
  return t;
}
function Ht() {
  zt = !1;
  for (let e of Lt) {
    e.f & 1024 && k(e, g);
    let t;
    try {
      t = Wn(e);
    } catch {
      t = !0;
    }
    t && Yn(e);
  }
  Lt.clear();
}
function Ut(e) {
  P(e, e.v + 1);
}
function Wt(e, t, n) {
  var r = e.reactions;
  if (r !== null)
    for (var i = He(), a = r.length, o = 0; o < a; o++) {
      var s = r[o],
        c = s.f;
      if (!(!i && s === H)) {
        var l = (c & h) === 0;
        if ((l && k(s, t), c & 131072)) Lt.add(s);
        else if (c & 2) {
          var u = s;
          (j?.delete(u),
            c & 65536 ||
              (c & 512 && (H === null || !(H.f & 2097152)) && (s.f |= x),
              Wt(u, g, n)));
        } else if (l) {
          var d = s;
          (c & 16 && M !== null && M.add(d), n === null ? Pt(d) : n.push(d));
        }
      }
    }
}
function F(t) {
  if (typeof t != `object` || !t || oe in t) return t;
  let n = l(t);
  if (n !== s && n !== c) return t;
  var r = new Map(),
    i = e(t),
    o = N(0),
    u = null,
    d = Vn,
    f = (e) => {
      if (Vn === d) return e();
      var t = z,
        n = Vn;
      (V(null), Hn(d));
      var r = e();
      return (V(t), Hn(n), r);
    };
  return (
    i && r.set(`length`, N(t.length, u)),
    new Proxy(t, {
      defineProperty(e, t, n) {
        (!(`value` in n) ||
          n.configurable === !1 ||
          n.enumerable === !1 ||
          n.writable === !1) &&
          be();
        var i = r.get(t);
        return (
          i === void 0
            ? f(() => {
                var e = N(n.value, u);
                return (r.set(t, e), e);
              })
            : P(i, n.value, !0),
          !0
        );
      },
      deleteProperty(e, t) {
        var n = r.get(t);
        if (n === void 0) {
          if (t in e) {
            let e = f(() => N(S, u));
            (r.set(t, e), Ut(o));
          }
        } else (P(n, S), Ut(o));
        return !0;
      },
      get(e, n, i) {
        if (n === oe) return t;
        var o = r.get(n),
          s = n in e;
        if (
          (o === void 0 &&
            (!s || a(e, n)?.writable) &&
            ((o = f(() => N(F(s ? e[n] : S), u))), r.set(n, o)),
          o !== void 0)
        ) {
          var c = K(o);
          return c === S ? void 0 : c;
        }
        return Reflect.get(e, n, i);
      },
      getOwnPropertyDescriptor(e, t) {
        var n = Reflect.getOwnPropertyDescriptor(e, t);
        if (n && `value` in n) {
          var i = r.get(t);
          i && (n.value = K(i));
        } else if (n === void 0) {
          var a = r.get(t),
            o = a?.v;
          if (a !== void 0 && o !== S)
            return { enumerable: !0, configurable: !0, value: o, writable: !0 };
        }
        return n;
      },
      has(e, t) {
        if (t === oe) return !0;
        var n = r.get(t),
          i = (n !== void 0 && n.v !== S) || Reflect.has(e, t);
        return (n !== void 0 || (H !== null && (!i || a(e, t)?.writable))) &&
          (n === void 0 && ((n = f(() => N(i ? F(e[t]) : S, u))), r.set(t, n)),
          K(n) === S)
          ? !1
          : i;
      },
      set(e, t, n, s) {
        var c = r.get(t),
          l = t in e;
        if (i && t === `length`)
          for (var d = n; d < c.v; d += 1) {
            var p = r.get(d + ``);
            p === void 0
              ? d in e && ((p = f(() => N(S, u))), r.set(d + ``, p))
              : P(p, S);
          }
        if (c === void 0)
          (!l || a(e, t)?.writable) &&
            ((c = f(() => N(void 0, u))), P(c, F(n)), r.set(t, c));
        else {
          l = c.v !== S;
          var m = f(() => F(n));
          P(c, m);
        }
        var h = Reflect.getOwnPropertyDescriptor(e, t);
        if ((h?.set && h.set.call(s, n), !l)) {
          if (i && typeof t == `string`) {
            var g = r.get(`length`),
              _ = Number(t);
            Number.isInteger(_) && _ >= g.v && P(g, _ + 1);
          }
          Ut(o);
        }
        return !0;
      },
      ownKeys(e) {
        K(o);
        var t = Reflect.ownKeys(e).filter((e) => {
          var t = r.get(e);
          return t === void 0 || t.v !== S;
        });
        for (var [n, i] of r) i.v !== S && !(n in e) && t.push(n);
        return t;
      },
      setPrototypeOf() {
        xe();
      },
    })
  );
}
new Set([
  `copyWithin`,
  `fill`,
  `pop`,
  `push`,
  `reverse`,
  `shift`,
  `sort`,
  `splice`,
  `unshift`,
]);
var Gt, Kt, qt, Jt;
function Yt() {
  if (Gt === void 0) {
    ((Gt = window), (Kt = /Firefox/.test(navigator.userAgent)));
    var e = Element.prototype,
      t = Node.prototype,
      n = Text.prototype;
    ((qt = a(t, `firstChild`).get),
      (Jt = a(t, `nextSibling`).get),
      u(e) &&
        ((e[le] = void 0), (e[ce] = null), (e[ue] = void 0), (e.__e = void 0)),
      u(n) && (n[de] = void 0));
  }
}
function Xt(e = ``) {
  return document.createTextNode(e);
}
function Zt(e) {
  return qt.call(e);
}
function Qt(e) {
  return Jt.call(e);
}
function I(e, t) {
  if (!C) return Zt(e);
  var n = Zt(w);
  if (n === null) n = w.appendChild(Xt());
  else if (t && n.nodeType !== 3) {
    var r = Xt();
    return (n?.before(r), T(r), r);
  }
  return (t && nn(n), T(n), n);
}
function $t(e, t = !1) {
  if (!C) {
    var n = Zt(e);
    return n instanceof Comment && n.data === `` ? Qt(n) : n;
  }
  if (t) {
    if (w?.nodeType !== 3) {
      var r = Xt();
      return (w?.before(r), T(r), r);
    }
    nn(w);
  }
  return w;
}
function L(e, t = 1, n = !1) {
  let r = C ? w : e;
  for (var i; t--; ) ((i = r), (r = Qt(r)));
  if (!C) return r;
  if (n) {
    if (r?.nodeType !== 3) {
      var a = Xt();
      return (r === null ? i?.after(a) : r.before(a), T(a), a);
    }
    nn(r);
  }
  return (T(r), r);
}
function en() {
  return !D || M !== null ? !1 : (H.f & v) !== 0;
}
function tn(e, t, n) {
  return t == null || t === `http://www.w3.org/1999/xhtml`
    ? n
      ? document.createElement(e, { is: n })
      : document.createElement(e)
    : n
      ? document.createElementNS(t, e, { is: n })
      : document.createElementNS(t, e);
}
function nn(e) {
  if (e.nodeValue.length < 65536) return;
  let t = e.nextSibling;
  for (; t !== null && t.nodeType === 3; )
    (t.remove(), (e.nodeValue += t.nodeValue), (t = e.nextSibling));
}
var rn = !1;
function an() {
  rn ||
    ((rn = !0),
    document.addEventListener(
      `reset`,
      (e) => {
        Promise.resolve().then(() => {
          if (!e.defaultPrevented) for (let t of e.target.elements) t[fe]?.();
        });
      },
      { capture: !0 },
    ));
}
function on(e) {
  var t = z,
    n = H;
  (V(null), Fn(null));
  try {
    return e();
  } finally {
    (V(t), Fn(n));
  }
}
function sn(e, t, n, r = n) {
  e.addEventListener(t, () => on(n));
  let i = e[fe];
  (i
    ? (e[fe] = () => {
        (i(), r(!0));
      })
    : (e[fe] = () => r(!0)),
    an());
}
function cn(e) {
  (H === null && (z === null && ve(e), _e()), Nn && ge(e));
}
function ln(e, t) {
  var n = t.last;
  n === null
    ? (t.last = t.first = e)
    : ((n.next = e), (e.prev = n), (t.last = e));
}
function un(e, t) {
  var n = H;
  n !== null && n.f & 8192 && (e |= _);
  var r = {
    ctx: O,
    deps: null,
    nodes: null,
    f: e | h | 512,
    first: null,
    fn: t,
    last: null,
    next: null,
    parent: n,
    b: n && n.b,
    prev: null,
    teardown: null,
    wv: 0,
    ac: null,
  };
  A?.register_created_effect(r);
  var i = r;
  if (e & 4) wt === null ? Ot.ensure().schedule(r) : wt.push(r);
  else if (t !== null) {
    try {
      Yn(r);
    } catch (e) {
      throw (R(r), e);
    }
    i.deps === null &&
      i.teardown === null &&
      i.nodes === null &&
      i.first === i.last &&
      !(i.f & 524288) &&
      ((i = i.first), e & 16 && e & 65536 && i !== null && (i.f |= y));
  }
  if (
    i !== null &&
    ((i.parent = n), n !== null && ln(i, n), z !== null && z.f & 2 && !(e & 64))
  ) {
    var a = z;
    (a.effects ??= []).push(i);
  }
  return r;
}
function dn() {
  return z !== null && !B;
}
function fn(e) {
  let t = un(8, null);
  return (k(t, m), (t.teardown = e), t);
}
function pn(e) {
  cn(`$effect`);
  var t = H.f;
  if (!z && t & 32 && O !== null && !O.i) {
    var n = O;
    (n.e ??= []).push(e);
  } else return mn(e);
}
function mn(e) {
  return un(4 | ne, e);
}
function hn(e) {
  Ot.ensure();
  let t = un(64 | b, e);
  return (e = {}) =>
    new Promise((n) => {
      e.outro
        ? En(t, () => {
            (R(t), n(void 0));
          })
        : (R(t), n(void 0));
    });
}
function gn(e) {
  return un(ie | b, e);
}
function _n(e, t = 0) {
  return un(8 | t, e);
}
function vn(e, t = [], n = [], r = []) {
  it(r, t, n, (t) => {
    un(8, () => {
      e(...t.map(K));
    });
  });
}
function yn(e, t = 0) {
  return un(16 | t, e);
}
function bn(e) {
  return un(32 | b, e);
}
function xn(e) {
  var t = e.teardown;
  if (t !== null) {
    let e = Nn,
      n = z;
    (Pn(!0), V(null));
    try {
      t.call(null);
    } finally {
      (Pn(e), V(n));
    }
  }
}
function Sn(e, t = !1) {
  var n = e.first;
  for (e.first = e.last = null; n !== null; ) {
    let e = n.ac;
    e !== null &&
      on(() => {
        e.abort(pe);
      });
    var r = n.next;
    (n.f & 64 ? (n.parent = null) : R(n, t), (n = r));
  }
}
function Cn(e) {
  for (var t = e.first; t !== null; ) {
    var n = t.next;
    (t.f & 32 || R(t), (t = n));
  }
}
function R(e, t = !0) {
  var n = !1;
  ((t || e.f & 262144) &&
    e.nodes !== null &&
    e.nodes.end !== null &&
    (wn(e.nodes.start, e.nodes.end), (n = !0)),
    (e.f |= te),
    Sn(e, t && !n),
    Jn(e, 0));
  var r = e.nodes && e.nodes.t;
  if (r !== null) for (let e of r) e.stop();
  (xn(e), (e.f ^= te), (e.f |= ee));
  var i = e.parent;
  (i !== null && i.first !== null && Tn(e),
    (e.next =
      e.prev =
      e.teardown =
      e.ctx =
      e.deps =
      e.fn =
      e.nodes =
      e.ac =
      e.b =
        null));
}
function wn(e, t) {
  for (; e !== null; ) {
    var n = e === t ? null : Qt(e);
    (e.remove(), (e = n));
  }
}
function Tn(e) {
  var t = e.parent,
    n = e.prev,
    r = e.next;
  (n !== null && (n.next = r),
    r !== null && (r.prev = n),
    t !== null &&
      (t.first === e && (t.first = r), t.last === e && (t.last = n)));
}
function En(e, t, n = !0) {
  var r = [];
  Dn(e, r, !0);
  var i = () => {
      (n && R(e), t && t());
    },
    a = r.length;
  if (a > 0) {
    var o = () => --a || i();
    for (var s of r) s.out(o);
  } else i();
}
function Dn(e, t, n) {
  if (!(e.f & 8192)) {
    e.f ^= _;
    var r = e.nodes && e.nodes.t;
    if (r !== null) for (let e of r) (e.is_global || n) && t.push(e);
    for (var i = e.first; i !== null; ) {
      var a = i.next;
      if (!(i.f & 64)) {
        var o = (i.f & 65536) != 0 || ((i.f & 32) != 0 && (e.f & 16) != 0);
        Dn(i, t, o ? n : !1);
      }
      i = a;
    }
  }
}
function On(e) {
  kn(e, !0);
}
function kn(e, t) {
  if (e.f & 8192) {
    ((e.f ^= _), e.f & 1024 || (k(e, h), Ot.ensure().schedule(e)));
    for (var n = e.first; n !== null; ) {
      var r = n.next,
        i = (n.f & 65536) != 0 || (n.f & 32) != 0;
      (kn(n, i ? t : !1), (n = r));
    }
    var a = e.nodes && e.nodes.t;
    if (a !== null) for (let e of a) (e.is_global || t) && e.in();
  }
}
function An(e, t) {
  if (e.nodes)
    for (var n = e.nodes.start, r = e.nodes.end; n !== null; ) {
      var i = n === r ? null : Qt(n);
      (t.append(n), (n = i));
    }
}
var jn = null,
  Mn = !1,
  Nn = !1;
function Pn(e) {
  Nn = e;
}
var z = null,
  B = !1;
function V(e) {
  z = e;
}
var H = null;
function Fn(e) {
  H = e;
}
var In = null;
function Ln(e) {
  z !== null && (!D || z.f & 2) && (In ??= new Set()).add(e);
}
var U = null,
  W = 0,
  G = null;
function Rn(e) {
  G = e;
}
var zn = 1,
  Bn = 0,
  Vn = Bn;
function Hn(e) {
  Vn = e;
}
function Un() {
  return ++zn;
}
function Wn(e) {
  var t = e.f;
  if (t & 2048) return !0;
  if ((t & 2 && (e.f &= ~x), t & 4096)) {
    for (var n = e.deps, r = n.length, i = 0; i < r; i++) {
      var a = n[i];
      if ((Wn(a) && ht(a), a.wv > e.wv)) return !0;
    }
    t & 512 && j === null && k(e, m);
  }
  return !1;
}
function Gn(e, t, n = !0) {
  var r = e.reactions;
  if (r !== null && !(!D && In !== null && In.has(e)))
    for (var i = 0; i < r.length; i++) {
      var a = r[i];
      a.f & 2
        ? Gn(a, t, !1)
        : t === a && (n ? k(a, h) : a.f & 1024 && k(a, g), Pt(a));
    }
}
function Kn(e) {
  var t = U,
    n = W,
    r = G,
    i = z,
    a = In,
    o = O,
    s = B,
    c = Vn,
    l = e.f;
  ((U = null),
    (W = 0),
    (G = null),
    (z = l & 96 ? null : e),
    (In = null),
    ze(e.ctx),
    (B = !1),
    (Vn = ++Bn),
    e.ac !== null &&
      (on(() => {
        e.ac.abort(pe);
      }),
      (e.ac = null)));
  try {
    e.f |= re;
    var u = e.fn,
      d = u();
    e.f |= v;
    var f = e.deps,
      p = A?.is_fork;
    if (U !== null) {
      var m;
      if ((p || Jn(e, W), f !== null && W > 0))
        for (f.length = W + U.length, m = 0; m < U.length; m++) f[W + m] = U[m];
      else e.deps = f = U;
      if (dn() && e.f & 512)
        for (m = W; m < f.length; m++) (f[m].reactions ??= []).push(e);
    } else !p && f !== null && W < f.length && (Jn(e, W), (f.length = W));
    if (He() && G !== null && !B && f !== null && !(e.f & 6146))
      for (m = 0; m < G.length; m++) Gn(G[m], e);
    if (i !== null && i !== e) {
      if ((Bn++, i.deps !== null))
        for (let e = 0; e < n; e += 1) i.deps[e].rv = Bn;
      if (t !== null) for (let e of t) e.rv = Bn;
      G !== null && (r === null ? (r = G) : r.push(...G));
    }
    return (e.f & 8388608 && (e.f ^= ae), d);
  } catch (e) {
    return qe(e);
  } finally {
    ((e.f ^= re),
      (U = t),
      (W = n),
      (G = r),
      (z = i),
      (In = a),
      ze(o),
      (B = s),
      (Vn = c));
  }
}
function qn(e, r) {
  let i = r.reactions;
  if (i !== null) {
    var a = t.call(i, e);
    if (a !== -1) {
      var o = i.length - 1;
      o === 0 ? (i = r.reactions = null) : ((i[a] = i[o]), i.pop());
    }
  }
  if (i === null && r.f & 2 && (U === null || !n.call(U, r))) {
    var s = r;
    (s.f & 512 && ((s.f ^= 512), (s.f &= ~x)),
      s.v !== S && Xe(s),
      gt(s),
      Jn(s, 0));
  }
}
function Jn(e, t) {
  var n = e.deps;
  if (n !== null) for (var r = t; r < n.length; r++) qn(e, n[r]);
}
function Yn(e) {
  var t = e.f;
  if (!(t & 16384)) {
    k(e, m);
    var n = H,
      r = Mn;
    ((H = e), (Mn = !0));
    try {
      (t & 16777232 ? Cn(e) : Sn(e), xn(e));
      var i = Kn(e);
      ((e.teardown = typeof i == `function` ? i : null), (e.wv = zn));
    } finally {
      ((Mn = r), (H = n));
    }
  }
}
async function Xn() {
  if (D)
    return new Promise((e) => {
      (requestAnimationFrame(() => e()), setTimeout(() => e()));
    });
  (await Promise.resolve(), kt());
}
function K(e) {
  var t = (e.f & 2) != 0;
  if (
    (jn?.add(e),
    z !== null &&
      !B &&
      !(H !== null && H.f & 16384) &&
      (In === null || !In.has(e)))
  ) {
    var r = z.deps;
    if (z.f & 2097152)
      e.rv < Bn &&
        ((e.rv = Bn),
        U === null && r !== null && r[W] === e
          ? W++
          : U === null
            ? (U = [e])
            : U.push(e));
    else {
      ((z.deps ??= []), n.call(z.deps, e) || z.deps.push(e));
      var i = e.reactions;
      i === null ? (e.reactions = [z]) : n.call(i, z) || i.push(z);
    }
  }
  if (Nn && Rt.has(e)) return Rt.get(e);
  if (t) {
    var a = e;
    if (Nn) {
      var o = a.v;
      return (
        ((!(a.f & 1024) && a.reactions !== null) || Qn(a)) && (o = mt(a)),
        Rt.set(a, o),
        o
      );
    }
    var s = (a.f & 512) == 0 && !B && z !== null && (Mn || (z.f & 512) != 0),
      c = (a.f & v) === 0;
    (Wn(a) && (s && (a.f |= 512), ht(a)), s && !c && (_t(a), Zn(a)));
  }
  if (j?.has(e)) return j.get(e);
  if (e.f & 8388608) throw e.v;
  return e.v;
}
function Zn(e) {
  if (((e.f |= 512), e.deps !== null))
    for (let t of e.deps)
      ((t.reactions ??= []).push(e), t.f & 2 && !(t.f & 512) && (_t(t), Zn(t)));
}
function Qn(e) {
  if (e.v === S) return !0;
  if (e.deps === null) return !1;
  for (let t of e.deps) if (Rt.has(t) || (t.f & 2 && Qn(t))) return !0;
  return !1;
}
function $n(e) {
  var t = B;
  try {
    return ((B = !0), e());
  } finally {
    B = t;
  }
}
[
  ...`allowfullscreen.async.autofocus.autoplay.checked.controls.default.disabled.formnovalidate.indeterminate.inert.ismap.loop.multiple.muted.nomodule.novalidate.open.playsinline.readonly.required.reversed.seamless.selected.webkitdirectory.defer.disablepictureinpicture.disableremoteplayback`.split(
    `.`,
  ),
];
var er = [`touchstart`, `touchmove`];
function tr(e) {
  return er.includes(e);
}
var nr = Symbol(`events`),
  rr = new Set(),
  ir = new Set();
function q(e, t, n) {
  (t[nr] ??= {})[e] = n;
}
function ar(e) {
  for (var t = 0; t < e.length; t++) rr.add(e[t]);
  for (var n of ir) n(e);
}
var or = null;
function sr(e) {
  var t = this,
    n = t.ownerDocument,
    r = e.type,
    a = e.composedPath?.() || [],
    o = a[0] || e.target;
  or = e;
  var s = 0,
    c = or === e && e[nr];
  if (c) {
    var l = a.indexOf(c);
    if (l !== -1 && (t === document || t === window)) {
      e[nr] = t;
      return;
    }
    var u = a.indexOf(t);
    if (u === -1) return;
    l <= u && (s = l);
  }
  if (((o = a[s] || e.target), o !== t)) {
    i(e, `currentTarget`, {
      configurable: !0,
      get() {
        return o || n;
      },
    });
    var d = z,
      f = H;
    (V(null), Fn(null));
    try {
      for (var p, m = []; o !== null && o !== t; ) {
        try {
          var h = o[nr]?.[r];
          h != null && (!o.disabled || e.target === o) && h.call(o, e);
        } catch (e) {
          p ? m.push(e) : (p = e);
        }
        if (e.cancelBubble) break;
        (s++, (o = s < a.length ? a[s] : null));
      }
      if (p) {
        for (let e of m)
          queueMicrotask(() => {
            throw e;
          });
        throw p;
      }
    } finally {
      ((e[nr] = t), delete e.currentTarget, V(d), Fn(f));
    }
  }
}
var cr =
  globalThis?.window?.trustedTypes &&
  globalThis.window.trustedTypes.createPolicy(`svelte-trusted-html`, {
    createHTML: (e) => e,
  });
function lr(e) {
  return cr?.createHTML(e) ?? e;
}
function ur(e) {
  var t = tn(`template`);
  return ((t.innerHTML = lr(e.replaceAll(`<!>`, `<!---->`))), t.content);
}
function dr(e, t) {
  var n = H;
  n.nodes === null && (n.nodes = { start: e, end: t, a: null, t: null });
}
function J(e, t) {
  var n = (t & 1) != 0,
    r = (t & 2) != 0,
    i,
    a = !e.startsWith(`<!>`);
  return () => {
    if (C) return (dr(w, null), w);
    i === void 0 && ((i = ur(a ? e : `<!>` + e)), n || (i = Zt(i)));
    var t = r || Kt ? document.importNode(i, !0) : i.cloneNode(!0);
    if (n) {
      var o = Zt(t),
        s = t.lastChild;
      dr(o, s);
    } else dr(t, t);
    return t;
  };
}
function fr() {
  if (C) return (dr(w, null), w);
  var e = document.createDocumentFragment(),
    t = document.createComment(``),
    n = Xt();
  return (e.append(t, n), dr(t, n), e);
}
function Y(e, t) {
  if (C) {
    var n = H;
    ((!(n.f & 32768) || n.nodes.end === null) && (n.nodes.end = w), Ae());
    return;
  }
  e !== null && e.before(t);
}
function X(e, t) {
  var n = t == null ? `` : typeof t == `object` ? `${t}` : t;
  n !== (e[de] ??= e.nodeValue) && ((e[de] = n), (e.nodeValue = `${n}`));
}
function pr(e, t) {
  return hr(e, t);
}
var mr = new Map();
function hr(
  e,
  {
    target: t,
    anchor: n,
    props: i = {},
    events: a,
    context: o,
    intro: s = !0,
    transformError: c,
  },
) {
  Yt();
  var l = void 0,
    u = hn(() => {
      var s = n ?? t.appendChild(Xt());
      nt(
        s,
        { pending: () => {} },
        (t) => {
          Be({});
          var n = O;
          if (
            (o && (n.c = o),
            a && (i.$$events = a),
            C && dr(t, null),
            (l = e(t, i) || {}),
            C &&
              ((H.nodes.end = w),
              w === null || w.nodeType !== 8 || w.data !== `]`))
          )
            throw (De(), we);
          Ve();
        },
        c,
      );
      var u = new Set(),
        d = (e) => {
          for (var n = 0; n < e.length; n++) {
            var r = e[n];
            if (!u.has(r)) {
              u.add(r);
              var i = tr(r);
              for (let e of [t, document]) {
                var a = mr.get(e);
                a === void 0 && ((a = new Map()), mr.set(e, a));
                var o = a.get(r);
                o === void 0
                  ? (e.addEventListener(r, sr, { passive: i }), a.set(r, 1))
                  : a.set(r, o + 1);
              }
            }
          }
        };
      return (
        d(r(rr)),
        ir.add(d),
        () => {
          for (var e of u)
            for (let n of [t, document]) {
              var r = mr.get(n),
                i = r.get(e);
              --i == 0
                ? (n.removeEventListener(e, sr),
                  r.delete(e),
                  r.size === 0 && mr.delete(n))
                : r.set(e, i);
            }
          (ir.delete(d), s !== n && s.parentNode?.removeChild(s));
        }
      );
    });
  return (gr.set(l, u), l);
}
var gr = new WeakMap(),
  _r = class {
    anchor;
    #e = new Map();
    #t = new Map();
    #n = new Map();
    #r = new Set();
    #i = !0;
    constructor(e, t = !0) {
      ((this.anchor = e), (this.#i = t));
    }
    #a = (e) => {
      if (this.#e.has(e)) {
        var t = this.#e.get(e),
          n = this.#t.get(t);
        if (n) (On(n), this.#r.delete(t));
        else {
          var r = this.#n.get(t);
          r &&
            (On(r.effect),
            this.#t.set(t, r.effect),
            this.#n.delete(t),
            r.fragment.lastChild.remove(),
            this.anchor.before(r.fragment),
            (n = r.effect));
        }
        for (let [t, n] of this.#e) {
          if ((this.#e.delete(t), t === e)) break;
          let r = this.#n.get(n);
          r && (R(r.effect), this.#n.delete(n));
        }
        for (let [e, r] of this.#t) {
          if (e === t || this.#r.has(e)) continue;
          let i = () => {
            if (Array.from(this.#e.values()).includes(e)) {
              var t = document.createDocumentFragment();
              (An(r, t),
                t.append(Xt()),
                this.#n.set(e, { effect: r, fragment: t }));
            } else R(r);
            (this.#r.delete(e), this.#t.delete(e));
          };
          this.#i || !n ? (this.#r.add(e), En(r, i, !1)) : i();
        }
      }
    };
    #o = (e) => {
      this.#e.delete(e);
      let t = Array.from(this.#e.values());
      for (let [e, n] of this.#n)
        t.includes(e) || (R(n.effect), this.#n.delete(e));
    };
    ensure(e, t) {
      var n = A,
        r = en();
      if (t && !this.#t.has(e) && !this.#n.has(e))
        if (r) {
          var i = document.createDocumentFragment(),
            a = Xt();
          (i.append(a),
            this.#n.set(e, { effect: bn(() => t(a)), fragment: i }));
        } else
          this.#t.set(
            e,
            bn(() => t(this.anchor)),
          );
      if ((this.#e.set(n, e), r)) {
        for (let [t, r] of this.#t)
          t === e ? n.unskip_effect(r) : n.skip_effect(r);
        for (let [t, r] of this.#n)
          t === e ? n.unskip_effect(r.effect) : n.skip_effect(r.effect);
        (n.oncommit(this.#a), n.ondiscard(this.#o));
      } else (C && (this.anchor = w), this.#a(n));
    }
  };
function vr(e, t, n = !1) {
  var r;
  C && ((r = w), Ae());
  var i = new _r(e),
    a = n ? y : 0;
  function o(e, t) {
    if (C) {
      var n = Ne(r);
      if (e !== parseInt(n.substring(1))) {
        var a = Me();
        (T(a), (i.anchor = a), ke(!1), i.ensure(e, t), ke(!0));
        return;
      }
    }
    i.ensure(e, t);
  }
  yn(() => {
    var e = !1;
    (t((t, n = 0) => {
      ((e = !0), o(n, t));
    }),
      e || o(-1, null));
  }, a);
}
function yr(e, t, n) {
  var r;
  C && ((r = w), Ae());
  var i = new _r(e);
  yn(() => {
    var e = t() ?? null;
    if (C && (Ne(r) === `[`) != (e !== null)) {
      var a = Me();
      (T(a),
        (i.anchor = a),
        ke(!1),
        i.ensure(e, e && ((t) => n(t, e))),
        ke(!0));
      return;
    }
    i.ensure(e, e && ((t) => n(t, e)));
  }, y);
}
var br = [
  ...` 	
\r\f\xA0\v﻿`,
];
function xr(e, t, n) {
  var r = e == null ? `` : `` + e;
  if ((t && (r = r ? r + ` ` + t : t), n)) {
    for (var i of Object.keys(n))
      if (n[i]) r = r ? r + ` ` + i : i;
      else if (r.length)
        for (var a = i.length, o = 0; (o = r.indexOf(i, o)) >= 0; ) {
          var s = o + a;
          (o === 0 || br.includes(r[o - 1])) &&
          (s === r.length || br.includes(r[s]))
            ? (r = (o === 0 ? `` : r.substring(0, o)) + r.substring(s + 1))
            : (o = s);
        }
  }
  return r === `` ? null : r;
}
function Sr(e, t = !1) {
  var n = t ? ` !important;` : `;`,
    r = ``;
  for (var i of Object.keys(e)) {
    var a = e[i];
    a != null && a !== `` && (r += ` ` + i + `: ` + a + n);
  }
  return r;
}
function Cr(e) {
  return e[0] !== `-` || e[1] !== `-` ? e.toLowerCase() : e;
}
function wr(e, t) {
  if (t) {
    var n = ``,
      r,
      i;
    if ((Array.isArray(t) ? ((r = t[0]), (i = t[1])) : (r = t), e)) {
      e = String(e)
        .replaceAll(/\s*\/\*.*?\*\/\s*/g, ``)
        .trim();
      var a = !1,
        o = 0,
        s = !1,
        c = [];
      (r && c.push(...Object.keys(r).map(Cr)),
        i && c.push(...Object.keys(i).map(Cr)));
      var l = 0,
        u = -1;
      let t = e.length;
      for (var d = 0; d < t; d++) {
        var f = e[d];
        if (
          (s
            ? f === `/` && e[d - 1] === `*` && (s = !1)
            : a
              ? a === f && (a = !1)
              : f === `/` && e[d + 1] === `*`
                ? (s = !0)
                : f === `"` || f === `'`
                  ? (a = f)
                  : f === `(`
                    ? o++
                    : f === `)` && o--,
          !s && a === !1 && o === 0)
        ) {
          if (f === `:` && u === -1) u = d;
          else if (f === `;` || d === t - 1) {
            if (u !== -1) {
              var p = Cr(e.substring(l, u).trim());
              if (!c.includes(p)) {
                f !== `;` && d++;
                var m = e.substring(l, d).trim();
                n += ` ` + m + `;`;
              }
            }
            ((l = d + 1), (u = -1));
          }
        }
      }
    }
    return (
      r && (n += Sr(r)),
      i && (n += Sr(i, !0)),
      (n = n.trim()),
      n === `` ? null : n
    );
  }
  return e == null ? null : String(e);
}
function Tr(e, t, n, r, i, a) {
  var o = e[le];
  if (C || o !== n || o === void 0) {
    var s = xr(n, r, a);
    ((!C || s !== e.getAttribute(`class`)) &&
      (s == null
        ? e.removeAttribute(`class`)
        : t
          ? (e.className = s)
          : e.setAttribute(`class`, s)),
      (e[le] = n));
  } else if (a && i !== a)
    for (var c in a) {
      var l = !!a[c];
      (i == null || l !== !!i[c]) && e.classList.toggle(c, l);
    }
  return a;
}
function Er(e, t = {}, n, r) {
  for (var i in n) {
    var a = n[i];
    t[i] !== a &&
      (n[i] == null ? e.style.removeProperty(i) : e.style.setProperty(i, a, r));
  }
}
function Dr(e, t, n, r) {
  var i = e[ue];
  if (C || i !== t) {
    var a = wr(t, r);
    ((!C || a !== e.getAttribute(`style`)) &&
      (a == null ? e.removeAttribute(`style`) : (e.style.cssText = a)),
      (e[ue] = t));
  } else
    r &&
      (Array.isArray(r)
        ? (Er(e, n?.[0], r[0]), Er(e, n?.[1], r[1], `important`))
        : Er(e, n, r));
  return r;
}
var Or = Symbol(`is custom element`),
  kr = Symbol(`is html`),
  Ar = me ? `link` : `LINK`;
function jr(e) {
  if (C) {
    var t = !1,
      n = () => {
        if (!t) {
          if (((t = !0), e.hasAttribute(`value`))) {
            var n = e.value;
            (Z(e, `value`, null), (e.value = n));
          }
          if (e.hasAttribute(`checked`)) {
            var r = e.checked;
            (Z(e, `checked`, null), (e.checked = r));
          }
        }
      };
    ((e[fe] = n), Ge(n), an());
  }
}
function Z(e, t, n, r) {
  var i = Mr(e);
  (C &&
    ((i[t] = e.getAttribute(t)),
    t === `src` || t === `srcset` || (t === `href` && e.nodeName === Ar))) ||
    (i[t] !== (i[t] = n) &&
      (t === `loading` && (e[se] = n),
      n == null
        ? e.removeAttribute(t)
        : typeof n != `string` && Pr(e).includes(t)
          ? (e[t] = n)
          : e.setAttribute(t, n)));
}
function Mr(e) {
  return (e[ce] ??= {
    [Or]: e.nodeName.includes(`-`),
    [kr]: e.namespaceURI === Te,
  });
}
var Nr = new Map();
function Pr(e) {
  var t = e.getAttribute(`is`) || e.nodeName,
    n = Nr.get(t);
  if (n) return n;
  Nr.set(t, (n = []));
  for (var r, i = e, a = Element.prototype; a !== i; ) {
    for (var s in ((r = o(i)), r))
      r[s].set &&
        s !== `innerHTML` &&
        s !== `textContent` &&
        s !== `innerText` &&
        n.push(s);
    i = l(i);
  }
  return n;
}
function Fr(e, t, n = t) {
  var r = new WeakSet();
  (sn(e, `input`, async (i) => {
    var a = i ? e.defaultValue : e.value;
    if (
      ((a = Ir(e) ? Lr(a) : a),
      n(a),
      A !== null && r.add(A),
      await Xn(),
      a !== (a = t()))
    ) {
      var o = e.selectionStart,
        s = e.selectionEnd,
        c = e.value.length;
      if (((e.value = a ?? ``), s !== null)) {
        var l = e.value.length;
        o === s && s === c && l > c
          ? ((e.selectionStart = l), (e.selectionEnd = l))
          : ((e.selectionStart = o), (e.selectionEnd = Math.min(s, l)));
      }
    }
  }),
    ((C && e.defaultValue !== e.value) || ($n(t) == null && e.value)) &&
      (n(Ir(e) ? Lr(e.value) : e.value), A !== null && r.add(A)),
    _n(() => {
      var n = t();
      if (e === document.activeElement) {
        var i = D ? bt : A;
        if (r.has(i)) return;
      }
      (Ir(e) && n === Lr(e.value)) ||
        (e.type === `date` && !n && !e.value) ||
        (n !== e.value && (e.value = n ?? ``));
    }));
}
function Ir(e) {
  var t = e.type;
  return t === `number` || t === `range`;
}
function Lr(e) {
  return e === `` ? null : +e;
}
typeof window < `u` && ((window.__svelte ??= {}).v ??= new Set()).add(`5`);
var Rr = F({ path: location.hash.slice(1) || `/` });
window.addEventListener(`hashchange`, () => {
  Rr.path = location.hash.slice(1) || `/`;
});
function Q(e) {
  location.hash = e;
}
function zr() {
  let e = N(F(localStorage.getItem(`mg_token`))),
    t = dt(() => K(e) !== null);
  function n(t) {
    (P(e, t, !0), localStorage.setItem(`mg_token`, t));
  }
  function r() {
    (P(e, null), localStorage.removeItem(`mg_token`), Q(`/login`));
  }
  async function i(e, t) {
    let r = await fetch(`/api/auth/login`, {
        method: `POST`,
        headers: { "Content-Type": `application/json` },
        body: JSON.stringify({ login: e, password: t, fp: null }),
      }),
      i = await r.json();
    return r.ok ? (n(i.token), Q(`/`), null) : (i.error ?? `Błąd logowania.`);
  }
  async function a(e, t) {
    let r = await fetch(`/api/auth/register`, {
        method: `POST`,
        headers: { "Content-Type": `application/json` },
        body: JSON.stringify({ login: e, password: t, fp: null }),
      }),
      i = await r.json();
    return r.ok ? (n(i.token), Q(`/`), null) : (i.error ?? `Błąd rejestracji.`);
  }
  return {
    get token() {
      return K(e);
    },
    get isLoggedIn() {
      return K(t);
    },
    login: i,
    register: a,
    logout: r,
  };
}
var Br = zr();
function Vr() {
  let e = N(void 0),
    t = N(void 0),
    n = N(void 0),
    r = N(0),
    i = null;
  async function a() {
    let t = await fetch(`/api/game/character`, {
      headers: { Authorization: `Bearer ${Br.token}` },
    });
    t.ok && P(e, (await t.json()).character, !0);
  }
  async function o() {
    let e = await fetch(`/api/game/online`);
    e.ok && P(r, (await e.json()).count ?? 0, !0);
  }
  async function s() {
    let e = await fetch(`/api/game/data`);
    e.ok && P(t, await e.json(), !0);
  }
  async function c() {
    let e = await fetch(`/api/camps/state`, {
      headers: { Authorization: `Bearer ${Br.token}` },
    });
    e.ok && P(n, await e.json(), !0);
  }
  async function l() {
    (await Promise.all([a(), o(), s(), c()]), (i = setInterval(o, 3e4)));
  }
  function u() {
    i !== null && clearInterval(i);
  }
  return {
    get character() {
      return K(e);
    },
    get gameData() {
      return K(t);
    },
    get onlineCount() {
      return K(r);
    },
    get campData() {
      return K(n);
    },
    init: l,
    destroy: u,
  };
}
var $ = Vr();
(Re(), ar([`click`]));
var Hr = J(`<div><h1>HOME</h1></div>`);
function Ur(e) {
  Y(e, Hr());
}
var Wr = J(`<div class="auth-error"> </div>`),
  Gr = J(
    `<div id="login-form"><div class="form-group"><label for="login-user">Login</label> <input id="login-user" type="text" autocomplete="username" placeholder="Twój login"/></div> <div class="form-group"><label for="login-pass">Hasło</label> <input id="login-pass" type="password" autocomplete="current-password" placeholder="Twoje hasło"/></div> <button class="btn btn-primary">Wejdź do Khorinis</button> <!></div>`,
  ),
  Kr = J(
    `<div id="register-form"><div class="form-group"><label for="reg-user">Login</label> <input id="reg-user" type="text" autocomplete="username" placeholder="Unikalny login (a-z, 0-9, _, -)"/></div> <div class="form-group"><label for="reg-pass">Hasło</label> <input id="reg-pass" type="password" autocomplete="new-password" placeholder="Hasło (max 30 znaków)"/></div> <div class="form-group"><label for="reg-pass2">Powtórz hasło</label> <input id="reg-pass2" type="password" placeholder="Powtórz hasło"/></div> <button class="btn btn-primary">Stwórz konto</button> <!></div>`,
  ),
  qr = J(
    `<div id="auth-screen"><div class="auth-box"><div class="auth-logo"><h1>Gothiczek.pl</h1> <p>Taki Gothic tylko malutki.</p> <div class="auth-online"><span class="online-dot"></span> <span id="online-auth-count"> </span> osób online</div></div> <div class="auth-tabs"><button>Zaloguj się</button> <button>Zarejestruj się</button></div> <!> <!></div></div>`,
  );
function Jr(e, t) {
  Be(t, !0);
  let n = N(`login`),
    r = N(``),
    i = N(``),
    a = N(``),
    o = N(``),
    s = N(``),
    c = N(``),
    l = N(``);
  function u(e) {
    (P(n, e, !0), P(a, ``), P(l, ``));
  }
  async function d() {
    if (!K(r).trim() || !K(i).trim()) {
      P(a, `Wypełnij wszystkie pola.`);
      return;
    }
    P(a, (await Br.login(K(r), K(i))) ?? ``, !0);
  }
  async function f() {
    if (!K(o).trim() || !K(s).trim() || !K(c).trim()) {
      P(l, `Wypełnij wszystkie pola.`);
      return;
    }
    if (!/^[a-z0-9_-]+$/i.test(K(o))) {
      P(l, `Login może zawierać tylko litery, cyfry, _ i -.`);
      return;
    }
    if (K(s) !== K(c)) {
      P(l, `Hasła nie są identyczne.`);
      return;
    }
    P(l, (await Br.register(K(o), K(s))) ?? ``, !0);
  }
  var p = qr(),
    m = I(p),
    h = I(m),
    g = L(I(h), 4),
    _ = L(I(g), 2),
    ee = I(_, !0);
  (E(_), je(), E(g), E(h));
  var v = L(h, 2),
    te = I(v);
  let y;
  var b = L(te, 2);
  let ne;
  E(v);
  var x = L(v, 2),
    re = (e) => {
      var t = Gr(),
        n = I(t),
        o = L(I(n), 2);
      (jr(o), Z(o, `maxlength`, 25), E(n));
      var s = L(n, 2),
        c = L(I(s), 2);
      (jr(c), Z(c, `maxlength`, 30), E(s));
      var l = L(s, 2),
        u = L(l, 2),
        f = (e) => {
          var t = Wr(),
            n = I(t, !0);
          (E(t), vn(() => X(n, K(a))), Y(e, t));
        };
      (vr(u, (e) => {
        K(a) && e(f);
      }),
        E(t),
        q(`keydown`, o, (e) => e.key === `Enter` && d()),
        Fr(
          o,
          () => K(r),
          (e) => P(r, e),
        ),
        q(`keydown`, c, (e) => e.key === `Enter` && d()),
        Fr(
          c,
          () => K(i),
          (e) => P(i, e),
        ),
        q(`click`, l, d),
        Y(e, t));
    };
  vr(x, (e) => {
    K(n) === `login` && e(re);
  });
  var ie = L(x, 2),
    ae = (e) => {
      var t = Kr(),
        n = I(t),
        r = L(I(n), 2);
      (jr(r), Z(r, `maxlength`, 25), E(n));
      var i = L(n, 2),
        a = L(I(i), 2);
      (jr(a), Z(a, `maxlength`, 30), E(i));
      var u = L(i, 2),
        d = L(I(u), 2);
      (jr(d), Z(d, `maxlength`, 30), E(u));
      var p = L(u, 2),
        m = L(p, 2),
        h = (e) => {
          var t = Wr(),
            n = I(t, !0);
          (E(t), vn(() => X(n, K(l))), Y(e, t));
        };
      (vr(m, (e) => {
        K(l) && e(h);
      }),
        E(t),
        Fr(
          r,
          () => K(o),
          (e) => P(o, e),
        ),
        Fr(
          a,
          () => K(s),
          (e) => P(s, e),
        ),
        Fr(
          d,
          () => K(c),
          (e) => P(c, e),
        ),
        q(`click`, p, f),
        Y(e, t));
    };
  (vr(ie, (e) => {
    K(n) === `register` && e(ae);
  }),
    E(m),
    E(p),
    vn(() => {
      (X(ee, $.onlineCount),
        (y = Tr(te, 1, `auth-tab`, null, y, { active: K(n) === `login` })),
        (ne = Tr(b, 1, `auth-tab`, null, ne, { active: K(n) === `register` })));
    }),
    q(`click`, te, () => u(`login`)),
    q(`click`, b, () => u(`register`)),
    Y(e, p),
    Ve());
}
ar([`click`, `keydown`]);
var Yr = {
    nasiona_jagod: {
      name: `Nasiona jagód`,
      growthMs: 36e5,
      yieldName: `Jagoda`,
      yieldItemId: `jagoda`,
    },
    nasiona_bagiennego_ziela: {
      name: `Nasiona bagiennego ziela`,
      growthMs: 108e5,
      yieldName: `Bagienne ziele`,
      yieldItemId: `bagienne_ziele`,
    },
    nasiona_czarnego_ziela: {
      name: `Nasiona czarnego ziela`,
      growthMs: 18e6,
      yieldName: `Czarne ziele`,
      yieldItemId: `czarne_ziele`,
    },
  },
  Xr = new Set(
    `brylka_rudy.brylka_zlota.brylka_siarki.brylka_wegla.brylka_zelaza.brylka_czarnej_rudy.skora_owcy.skora_wilka.skora_kretoszczura.skora_bestii.podpalka.spoiwo.magiczny_klejnot.element_bizuterii.zelazna_sztabka.czarny_ksztaltek.klamra.garbowana_skora.wzmacniana_skora.twarda_skora.pierscien_sily.pierscien_potegi.pierscien_wladzy.pierscien_zahartowany.pierscien_kutego_zelaza.pierscien_mistrza_kuzni.pierscien_czarnego_zelaza.pierscien_straznika_kopalni.pierscien_komandora.pierscien_wladcy_rudy.amulet_giganta.amulet_tytana.amulet_niezlomnego.amulet_hartownika.amulet_zelaznej_woli.amulet_mistrza_zelaza.amulet_czarnej_iskry.amulet_straznika_bariery.amulet_starego_obozu.amulet_sniacego.pas_wedrowca.pas_straznika.pas_gladiatora.pas_zahartowany.pas_zelaznego_lancucha.pas_kutego_zelaza.pas_czarnego_zelaza.pas_runicznego_zelaza.pas_mistrza_kopalni.pas_wladcy_bariery`.split(
      `.`,
    ),
  ),
  Zr = new Set([
    `ziele_lecznicze`,
    `mech_lesny`,
    `jadowita_jagoda`,
    `korzenie_lecznicze`,
    `torfowiec`,
    `bagienne_kwiaty`,
    `korzenie_gorcze`,
    `gorska_lawenda`,
    `mglista_ros`,
    `cienistrawa`,
  ]),
  Qr = {
    mikstura_lowcy: {
      name: `Mikstura Łowcy`,
      brewMs: 1200 * 1e3,
      recipe: { jagoda: 3, bagienne_ziele: 3, czarne_ziele: 3 },
      description: `Receptura zaginionego łowcy Gorutha z Mrocznego Lasu. Przez kilka minut każde uderzenie mieczem natychmiastowo pokonuje przeciwnika.`,
      effectDurationMs: 600 * 1e3,
      effectType: `hunterPotion`,
    },
    mikstura_wartownika: {
      name: `Mikstura Wartownika`,
      brewMs: 600 * 1e3,
      recipe: { jagoda: 5, bagienne_ziele: 5 },
      description: `Sekret straży khoriniskiej przekazywany z ust do ust. Natychmiastowo przyznaje wynagrodzenie za cztery godziny warty.`,
      effectDurationMs: null,
      effectType: `guardPotion`,
    },
    mikstura_wzrostu: {
      name: `Mikstura Wzrostu`,
      brewMs: 1800 * 1e3,
      recipe: { czarne_ziele: 3 },
      description: `Starożytna wiedza druidów z wyspy Irdorath, zapomniana przez wieki. Wszystkie zasiane zioła na działce natychmiast dojrzewają.`,
      effectDurationMs: null,
      effectType: `growthPotion`,
    },
    mikstura_kopacza: {
      name: `Mikstura Kopacza`,
      brewMs: 900 * 1e3,
      recipe: { jagoda: 1, bagienne_ziele: 1, czarne_ziele: 4 },
      description: `Stary sekret górników z Kopalni Khorinis. Przez 20 minut zwiększa szansę wydobycia każdej rudy o 10%.`,
      effectDurationMs: 1200 * 1e3,
      effectType: `minerPotion`,
    },
    wywar_zielarza: {
      name: `Wywar Zielarza`,
      brewMs: 1500 * 1e3,
      recipe: { cienistrawa: 2, ziele_lecznicze: 3 },
      description: `Starożytny przepis zapisany przez zielarzy Khorinis. Przez godzinę podwaja szansę znalezienia rzadkich roślin podczas zbieractwa.`,
      effectDurationMs: 3600 * 1e3,
      effectType: `foragingPotion`,
    },
    wywar_pogromcy: {
      name: `Wywar Pogromcy`,
      brewMs: 600 * 1e3,
      recipe: { ziele_lecznicze: 7 },
      description: `Tajemna mikstura dawnych pogromców potworów. Przez godzinę zwiększa łączną siłę bojową o 100 punktów podczas walki z monstrum.`,
      effectDurationMs: 3600 * 1e3,
      effectType: `monsterSlayerPotion`,
    },
  },
  $r = {
    hunting: { icon: `⚔`, label: `Polowanie` },
    guard: { icon: `🛡`, label: `Warta` },
    foraging: { icon: `🍃`, label: `Zbieractwo` },
    brewing: { icon: `⚗`, label: `Warzenie` },
    fishing: { icon: `🎣`, label: `Wędkarstwo` },
    mining: { icon: `⛏`, label: `Kopalnia` },
    cooking: { icon: `🍳`, label: `Gotowanie` },
  },
  ei = J(
    `<div class="stat-pill"><span class="act-icon"> </span> <span class="act-text"> </span></div>`,
  ),
  ti =
    J(`<header class="game-header"><div class="game-title">⚔ Gothiczek.pl</div> <div class="header-stats"><div class="stat-pill"><span class="stat-icon">★</span> Poz. <span class="stat-val" id="h-level"> </span></div> <div class="stat-pill"><span class="stat-icon">✦</span> EXP <span class="stat-val" id="h-exp"> </span>/<span class="stat-val" id="h-expn"> </span></div> <div class="stat-pill" id="h-lp-pill"><span class="stat-icon">📖</span><span class="stat-lbl">Punkty Nauki:</span><span class="stat-lbl-s">PN:</span><span class="stat-val" id="h-lp"> </span></div> <div class="stat-pill"><span class="stat-icon">◈</span> <span class="stat-val" id="h-gold"> </span><span class="stat-lbl">złota</span><span class="stat-lbl-s">zł</span><span id="gold-sum" class="stat-val"> <span id="gold-sum-tooltip">💰 <b> </b> po sprzedaniu zawartości
          plecaka<br/> 🧪 <b> </b> </span></span></div> <!> <div class="stat-pill effect-pill" id="h-effect-pill" style="display:none"><span class="stat-icon">⚔</span> Łowca: <span id="h-effect-timer">—</span></div> <div class="stat-pill effect-pill" id="m-effect-pill" style="display:none"><span class="stat-icon">⛏</span> Kopacz: <span id="m-effect-timer">—</span></div> <div class="stat-pill effect-pill" id="prayer-effect-pill" style="display:none"><span class="stat-icon">🙏</span> Modlitwa: <span id="prayer-effect-timer">—</span></div> <div class="stat-pill online-pill"><span class="online-dot"></span><span id="online-game-count"> </span></div></div> <div class="header-right"><span id="h-charname" style="font-family:'Cinzel',serif;color:var(--gold);font-size:0.85rem"> </span> <button class="logout-btn">Wyloguj</button></div> <div id="header-timers" class="header-timers-row"><button class="activity-timer-chip" style="cursor:pointer">🏟 Arena: 3h 36min</button><button class="activity-timer-chip" style="cursor:pointer">🎣 Wędkarstwo: 18s</button><button class="activity-timer-chip" style="cursor:pointer">🐉 Monstrum: 2h 38min</button><button class="activity-timer-chip" style="cursor:pointer">🎒 Kradzież: 2h 22min</button><button class="activity-timer-chip" style="cursor:pointer">🔑 Włamanie: 3h 36min</button></div></header>`);
function ni(e, t) {
  Be(t, !0);
  let n = dt(
      () =>
        $r[$.character?.activity?.type] ??
        ($.character?.inExpedition ? { icon: `🗺`, label: `Wyprawa` } : null),
    ),
    r = dt(() => ($.character?.gold ?? 0) + i() + a());
  function i() {
    let e = new Set(
        Object.keys(Yr).concat(
          Object.values(Yr).map((e) => e.yieldItemId),
          Object.keys(Qr || {}),
          Array.from(Zr),
          $.gameData?.weapons.map((e) => e.id) ?? [],
          $.gameData?.armors.map((e) => e.id) ?? [],
          $.gameData?.rings.map((e) => e.id) ?? [],
          $.gameData?.amulets.map((e) => e.id) ?? [],
          $.gameData?.belts.map((e) => e.id) ?? [],
        ),
      ),
      t = new Set(Xr);
    (t.delete(`skora_owcy`),
      t.delete(`skora_wilka`),
      t.delete(`skora_kretoszczura`),
      t.delete(`skora_bestii`));
    let n = 0;
    return (
      $.character?.inventory.forEach((r) => {
        if (e.has(r.itemId) || t.has(r.itemId)) return;
        let i = $.gameData?.items[r.itemId];
        if (!i || i?.noSell || !i.price) return;
        let a = $.character?.skills.negocjator
          ? Math.ceil(i.price * 1.05)
          : i.price;
        n += r.quantity * a;
      }),
      n
    );
  }
  function a() {
    let e = $.character;
    if (!e) return 0;
    let t = o(),
      n = s(),
      r = 10 + ((e.level || 1) - 1) * 2,
      i = e.skills?.straznik ? r * 2 : r,
      a = $.campData?.myCampId;
    if (!a) return 0;
    let c = $.campData?.camps[a]?.bonus?.type === `guard30` ? 1.3 : 1;
    return Math.floor(4 * i * c) * (t + n);
  }
  function o() {
    return (
      $.character?.inventory.find((e) => e.itemId === `mikstura_wartownika`)
        ?.quantity || 0
    );
  }
  function s() {
    let e = Qr.mikstura_wartownika.recipe;
    return Math.min(
      ...Object.keys(e).map((t) =>
        Math.floor(
          ($.character?.inventory.find((e) => e.itemId === t)?.quantity || 0) /
            e[t],
        ),
      ),
    );
  }
  var c = ti(),
    l = L(I(c), 2),
    u = I(l),
    d = L(I(u), 2),
    f = I(d, !0);
  (E(d), E(u));
  var p = L(u, 2),
    m = L(I(p), 2),
    h = I(m, !0);
  E(m);
  var g = L(m, 2),
    _ = I(g, !0);
  (E(g), E(p));
  var ee = L(p, 2),
    v = L(I(ee), 3),
    te = I(v, !0);
  (E(v), E(ee));
  var y = L(ee, 2),
    b = L(I(y), 2),
    ne = I(b, !0);
  E(b);
  var x = L(b, 3),
    re = I(x),
    ie = L(re),
    ae = L(I(ie)),
    oe = I(ae);
  E(ae);
  var se = L(ae, 4),
    ce = I(se);
  E(se);
  var le = L(se);
  (E(ie), E(x), E(y));
  var ue = L(y, 2),
    de = (e) => {
      var t = ei(),
        r = I(t),
        i = I(r, !0);
      E(r);
      var a = L(r, 2),
        o = I(a, !0);
      (E(a),
        E(t),
        vn(() => {
          (X(i, K(n).icon), X(o, K(n).label));
        }),
        Y(e, t));
    };
  vr(ue, (e) => {
    K(n) && e(de);
  });
  var fe = L(ue, 8),
    pe = L(I(fe)),
    me = I(pe);
  (E(pe), E(fe), E(l));
  var he = L(l, 2),
    ge = I(he),
    _e = I(ge, !0);
  E(ge);
  var ve = L(ge, 2);
  E(he);
  var ye = L(he, 2),
    be = I(ye),
    xe = L(be),
    Se = L(xe),
    Ce = L(Se),
    we = L(Ce);
  (E(ye),
    E(c),
    vn(
      (e, t, n, i) => {
        (X(f, $.character?.level),
          X(h, $.character?.exp),
          X(_, $.character?.expNeeded),
          X(te, $.character?.learningPoints),
          X(ne, $.character?.gold),
          X(re, `(${K(r) ?? ``} zł łącznie)`),
          X(oe, `${e ?? ``} zł`),
          X(ce, `${t ?? ``} zł`),
          X(
            le,
            ` po wytworzeniu(${n ?? ``})
          i użyciu(${i ?? ``}) mikstur wartownika`,
          ),
          X(me, `${$.onlineCount ?? ``} osób online`),
          X(_e, $.character?.name));
      },
      [() => i(), () => a(), () => s(), () => o()],
    ),
    q(`click`, ve, function (...e) {
      Br.logout?.apply(this, e);
    }),
    q(`click`, be, () => Q(`arena`)),
    q(`click`, xe, () => Q(`fishing`)),
    q(`click`, Se, () => Q(`camp`)),
    q(`click`, Ce, () => Q(`thieves`)),
    q(`click`, we, () => Q(`thieves`)),
    Y(e, c),
    Ve());
}
ar([`click`]);
var ri = J(`<div>ARENA</div>`);
function ii(e) {
  Y(e, ri());
}
var ai = J(
  `<aside class="game-sidebar-left"><div class="char-mini" id="char-mini-box"><div class="char-mini-name" id="mini-name"> </div> <svg id="mini-char-svg" width="50" height="75" viewBox="0 0 80 120" style="display:block;margin:4px auto"><rect x="30" y="6" width="20" height="22" rx="2" fill="#f0c8a0"></rect><rect x="30" y="6" width="20" height="7" rx="2" id="mc-hair"></rect><rect x="28" y="16" width="4" height="4" rx="1" fill="#2a1a0a"></rect><rect x="48" y="16" width="4" height="4" rx="1" fill="#2a1a0a"></rect><rect x="24" y="28" width="32" height="26" rx="2" id="mc-shirt"></rect><rect x="12" y="28" width="12" height="22" rx="2" id="mc-arm1"></rect><rect x="56" y="28" width="12" height="22" rx="2" id="mc-arm2"></rect><rect x="24" y="54" width="32" height="28" rx="2" id="mc-pants"></rect><rect x="24" y="66" width="13" height="20" rx="2" id="mc-leg1"></rect><rect x="43" y="66" width="13" height="20" rx="2" id="mc-leg2"></rect><rect x="22" y="84" width="14" height="8" rx="2" fill="#3a2818"></rect><rect x="44" y="84" width="14" height="8" rx="2" fill="#3a2818"></rect></svg> <div class="exp-bar-wrap"><div class="exp-bar-label"><span id="mini-exp-pct"> </span><span>do poz. <span id="mini-lvl-next"> </span></span></div> <div class="exp-bar"><div class="exp-bar-fill" id="mini-exp-bar"></div></div></div></div> <div class="nav-divider"></div> <div class="nav-groups"><div class="nav-group"><div class="nav-group-label">Aktywności</div> <button class="nav-btn" id="nav-hunt"><span class="nav-icon">⚔</span>Polowanie</button> <button class="nav-btn" id="nav-guard" style="position: relative;"><span class="nav-icon">🛡</span>Warta <div class="cd-overlay" style="display: none;"><span class="cd-text" style="background: rgba(0, 0, 0, 0); padding: 4px; border-width: medium; border-style: none; border-color: currentcolor; border-image: initial; color: rgb(46, 204, 113);"></span> <div class="cd-bar-track"><div class="cd-bar-fill" style="width: 100%; background: rgb(46, 204, 113);"></div></div></div></button> <button class="nav-btn" id="nav-expedition" style=""><span class="nav-icon">🗺</span>Wyprawa</button> <button class="nav-btn" id="nav-thieves" style="position: relative;"><span class="nav-icon">🗡</span>Gildia Złodziei <div class="cd-overlay"><span class="cd-text" style="background: rgba(0, 0, 0, 0.8); padding: 4px; border-width: 1px 1px medium; border-style: solid solid none; border-color: orangered orangered currentcolor; border-image: initial; color: orangered;">01:29</span> <div class="cd-bar-track"><div class="cd-bar-fill" style="width: 49.4571%; background: orangered;"></div></div></div></button> <button class="nav-btn" id="nav-arena" style="position: relative;"><span class="nav-icon">🏟</span>Arena <div class="cd-overlay"><span class="cd-text" style="background: rgba(0, 0, 0, 0.8); padding: 4px; border-width: 1px 1px medium; border-style: solid solid none; border-color: orangered orangered currentcolor; border-image: initial; color: orangered;">02:42</span> <div class="cd-bar-track"><div class="cd-bar-fill" style="width: 54.3123%; background: orangered;"></div></div></div></button> <button class="nav-btn" id="nav-foraging"><span class="nav-icon">🍃</span>Zbieractwo</button> <button class="nav-btn active" id="nav-fishing" style=""><span class="nav-icon">🎣</span>Wędkarstwo</button> <button class="nav-btn" id="nav-cooking" style=""><span class="nav-icon">🍳</span>Gotowanie</button> <button class="nav-btn" id="nav-mine"><span class="nav-icon">⛏</span>Kopalnia</button> <button class="nav-btn" id="nav-alchemy" style="position: relative;"><span class="nav-icon">⚗</span>Alchemia <div class="cd-overlay" style="display: none;"><span class="cd-text" style="background: rgba(0, 0, 0, 0); padding: 4px; border-width: medium; border-style: none; border-color: currentcolor; border-image: initial; color: rgb(46, 204, 113);"></span> <div class="cd-bar-track"><div class="cd-bar-fill" style="width: 100%; background: rgb(46, 204, 113);"></div></div></div></button> <button class="nav-btn" id="nav-camp" style="position: relative;"><span class="nav-icon">🏕</span>Obóz <div class="cd-overlay"><span class="cd-text" style="background: rgba(0, 0, 0, 0.8); padding: 4px; border-width: 1px 1px medium; border-style: solid solid none; border-color: orangered orangered currentcolor; border-image: initial; color: orangered;">01:44</span> <div class="cd-bar-track"><div class="cd-bar-fill" style="width: 58.3014%; background: orangered;"></div></div></div></button> <button class="nav-btn" id="nav-farm" style="position: relative;"><span class="nav-icon">🌱</span>Uprawa <div class="cd-overlay"><span class="cd-text" style="background: rgba(0, 0, 0, 0.8); padding: 4px; border-width: 1px 1px medium; border-style: solid solid none; border-color: orange orange currentcolor; border-image: initial; color: orange;">29:09</span> <div class="cd-bar-track"><div class="cd-bar-fill" style="width: 48.5708%; background: orange;"></div></div></div></button> <button class="nav-btn" id="nav-crafting"><span class="nav-icon">🔨</span>Wytwarzanie</button></div> <div class="nav-group"><div class="nav-group-label">Postać</div> <button class="nav-btn" id="nav-bag"><span class="nav-icon">🎒</span>Plecak</button> <button class="nav-btn" id="nav-skills"><span class="nav-icon">📖</span>Umiejętności</button> <button class="nav-btn" id="nav-quests"><span class="nav-icon">📜</span>Zadania</button> <button class="nav-btn" id="nav-titles"><span class="nav-icon">🎖</span>Tytuły</button></div> <div class="nav-group"><div class="nav-group-label">Miasto Khorinis</div> <button class="nav-btn" id="nav-shop"><span class="nav-icon">⚖</span>Kupiec</button> <button class="nav-btn" id="nav-daily"><span class="nav-icon">🎁</span>Nagrody</button> <button class="nav-btn" id="nav-rank"><span class="nav-icon">🏆</span>Ranking</button> <button class="nav-btn" id="nav-prison"><span class="nav-icon">⛓</span>Więzienie</button> <button class="nav-btn" id="nav-hazard"><span class="nav-icon">🎲</span>Hazard</button> <button class="nav-btn" id="nav-prayer"><span class="nav-icon">🙏</span>Modlitwa</button> <button class="nav-btn" id="nav-red-lantern"><span class="nav-icon">🏮</span>Czerwona Latarnia</button> <button class="nav-btn" id="nav-barber"><span class="nav-icon">✂</span>Golibroda</button></div> <div class="nav-group"><div class="nav-group-label">Inne</div> <button class="nav-btn nav-btn-support" id="nav-support"><span class="nav-icon">☕</span>Wesprzyj</button> <button class="nav-btn" id="nav-tickets"><span class="nav-icon">🎫</span>Zgłoszenia</button> <button class="nav-btn" id="nav-forum"><span class="nav-icon">💬</span>Forum</button> <button class="nav-btn" id="nav-cinema"><span class="nav-icon">🎬</span>Kino</button> <button class="nav-btn" id="nav-options"><span class="nav-icon">⚙</span>Opcje</button> <button class="nav-btn nav-btn-news ticket-unread" id="nav-news"><span class="nav-icon">📜</span>Co nowego</button> <button class="nav-btn nav-btn-faq" id="nav-faq"><span class="nav-icon">❓</span>FAQ</button></div></div></aside>`,
);
function oi(e, t) {
  Be(t, !0);
  let n = F($.character?.shirtColor),
    r = F($.character?.hairColor),
    i = F($.character?.pantsColor),
    a = N(!1),
    o = N(!1),
    s = N(!1),
    c = dt(() => ($.character?.expNeeded ?? 0) / ($.character?.exp ?? 1));
  var l = ai(),
    u = I(l),
    d = I(u),
    f = I(d, !0);
  E(d);
  var p = L(d, 2),
    m = L(I(p)),
    h = L(m, 3),
    g = L(h),
    _ = L(g),
    ee = L(_),
    v = L(ee),
    te = L(v);
  (je(2), E(p));
  var y = L(p, 2),
    b = I(y),
    ne = I(b),
    x = I(ne, !0);
  E(ne);
  var re = L(ne),
    ie = L(I(re)),
    ae = I(ie, !0);
  (E(ie), E(re), E(b));
  var oe = L(b, 2),
    se = I(oe);
  (E(oe), E(y), E(u));
  var ce = L(u, 4),
    le = I(ce),
    ue = L(I(le), 2),
    de = L(ue, 2),
    fe = L(de, 2),
    pe = L(fe, 2),
    me = L(pe, 2),
    he = L(me, 2),
    ge = L(he, 2),
    _e = L(ge, 2),
    ve = L(_e, 2),
    ye = L(ve, 2),
    be = L(ye, 2),
    xe = L(be, 2),
    Se = L(xe, 2);
  E(le);
  var Ce = L(le, 2),
    we = L(I(Ce), 2),
    S = L(we, 2),
    Te = L(S, 2),
    Ee = L(Te, 2);
  E(Ce);
  var De = L(Ce, 2),
    Oe = L(I(De), 2),
    C = L(Oe, 2),
    ke = L(C, 2),
    w = L(ke, 2),
    T = L(w, 2),
    Ae = L(T, 2),
    Me = L(Ae, 2),
    Ne = L(Me, 2);
  E(De);
  var Pe = L(De, 2),
    Fe = L(I(Pe), 2),
    Ie = L(Fe, 2),
    D = L(Ie, 2),
    Le = L(D, 2),
    Re = L(Le, 2),
    O = L(Re, 2),
    ze = L(O, 2);
  (E(Pe),
    E(ce),
    E(l),
    vn(() => {
      (X(f, $.character?.name),
        Z(m, `fill`, r),
        Z(h, `fill`, n),
        Z(g, `fill`, n),
        Z(_, `fill`, n),
        Z(ee, `fill`, i),
        Z(v, `fill`, i),
        Z(te, `fill`, i),
        X(x, K(c)),
        X(ae, ($.character?.level ?? 1) + 1),
        Dr(se, `width: ${K(c) ?? ``}%;`));
    }),
    q(`click`, ue, () => Q(`hunt`)),
    q(`click`, de, () => Q(`guard`)),
    q(`click`, fe, () => Q(`expedition`)),
    q(`click`, pe, () => Q(`thieves`)),
    q(`click`, me, () => Q(`arena`)),
    q(`click`, he, () => Q(`foraging`)),
    q(`click`, ge, () => Q(`fishing`)),
    q(`click`, _e, () => Q(`cooking`)),
    q(`click`, ve, () => Q(`mine`)),
    q(`click`, ye, () => Q(`alchemy`)),
    q(`click`, be, () => Q(`camp`)),
    q(`click`, xe, () => Q(`farm`)),
    q(`click`, Se, () => Q(`crafting`)),
    q(`click`, we, () => Q(`bag`)),
    q(`click`, S, () => Q(`skills`)),
    q(`click`, Te, () => Q(`quests`)),
    q(`click`, Ee, () => Q(`titles`)),
    q(`click`, Oe, () => Q(`shop`)),
    q(`click`, C, () => Q(`daily`)),
    q(`click`, ke, () => Q(`rank`)),
    q(`click`, w, () => Q(`prison`)),
    q(`click`, T, () => Q(`hazard`)),
    q(`click`, Ae, () => Q(`prayer`)),
    q(`click`, Me, () => Q(`red-lantern`)),
    q(`click`, Ne, () => Q(`barber`)),
    q(`click`, Fe, () => P(s, !0)),
    q(`click`, Ie, () => Q(`tickets`)),
    q(`click`, D, () => Q(`forum`)),
    q(`click`, Le, () => Q(`cinema`)),
    q(`click`, Re, () => Q(`options`)),
    q(`click`, O, () => P(a, !0)),
    q(`click`, ze, () => P(o, !0)),
    Y(e, l),
    Ve());
}
ar([`click`]);
var si = J(`<!> <div class="game-body"><main><!></main> <!></div>`, 1);
function ci(e, t) {
  Be(t, !0);
  let n = [`/login`],
    r = { "/": Ur, "/arena": ii };
  (pn(() => {
    !Br.isLoggedIn && !n.includes(Rr.path) && (Rr.path = `/login`);
  }),
    pn(() => {
      if (Br.isLoggedIn) return ($.init(), () => $.destroy());
    }));
  let i = dt(() => r[Rr.path] ?? Ur);
  var a = fr(),
    o = $t(a),
    s = (e) => {
      Jr(e, {});
    },
    c = (e) => {
      var t = si(),
        n = $t(t);
      ni(n, {});
      var r = L(n, 2),
        a = I(r);
      (yr(
        I(a),
        () => K(i),
        (e, t) => {
          t(e, {});
        },
      ),
        E(a),
        oi(L(a, 2), {}),
        E(r),
        Y(e, t));
    };
  (vr(o, (e) => {
    Br.isLoggedIn ? e(c, -1) : e(s);
  }),
    Y(e, a),
    Ve());
}
((document.body.innerHTML = `<div id="app"></div>`),
  pr(ci, { target: document.getElementById(`app`) }));
