/**
 * Which question types test the same skill. "Work through everything" asks one question per skill, and
 * full marks on it ticks off the rest of the group.
 *
 * In each group the first type is the one to ask: it covers the skill at exam standard. Long
 * exam-style and A* stretch types never go first (they take too long for a quick check), but full
 * marks on one counts. A type not listed here is a skill of its own, named by its title.
 *
 * Names in a group are slugs in its chapter; a type from another chapter is written out in full.
 */
import type { ChapterRef } from '../engine/templates/types';

type Group = [name: string, ...types: string[]];

const GROUPS: Record<string, Group[]> = {
  'P1.1': [
    ['Laws of indices', 'write-as-sum-of-powers', 'simplify-index-laws', 'evaluate-fractional-negative-index'],
    ['Simplifying surds', 'expand-surd-brackets', 'simplify-surds'],
  ],
  'P1.2': [['Solving quadratic equations', 'quadratic-formula-surds', 'solve-by-factorising']],
  'P1.3': [
    ['Simultaneous equations', 'linear-quadratic-simultaneous', 'linear-simultaneous'],
    ['Linear and quadratic inequalities', 'combined-inequalities', 'quadratic-inequality', 'linear-inequality'],
  ],
  'P1.4': [
    ['Graph transformations', 'transform-a-point', 'translate-equation', 'stretch-roots'],
    ['Direct and inverse proportion', 'proportion', 'reciprocal-model'],
  ],
  'P1.5': [
    ['Equations of straight lines', 'perpendicular-line', 'line-through-two-points'],
    ['Lengths, intersections and areas with lines', 'intersection-and-area', 'length-and-midpoint'],
  ],
  'P1.6': [
    ['Equation of a circle', 'centre-and-radius', 'circle-from-diameter'],
    ['Tangent to a circle', 'tangent-to-circle', 'long-circle-tangent-and-triangle'],
    ['Where lines meet circles', 'line-cuts-circle-points-and-chord', 'line-meets-circle-range'],
  ],
  'P1.7': [['Factor theorem', 'factor-theorem-find-k', 'factor-theorem-show-and-solve', 'factor-theorem-one-real-root', 'long-factor-theorem-and-inequality', 'polynomial-division']],
  'P1.8': [
    ['Binomial expansion', 'first-four-terms', 'coefficient-of-term'],
    ['Unknowns in a binomial expansion', 'find-unknown-coefficient', 'long-binomial-unknown-and-product'],
  ],
  'P1.9': [
    ['Cosine rule', 'cosine-rule-angle', 'cosine-rule-side'],
    ['Transformed trig graphs', 'trig-graph-features', 'trig-graph-intercepts'],
  ],
  'P1.10': [
    ['Solving trig equations', 'solve-multiple-angle', 'solve-shifted-angle', 'tan-identity-equation'],
    ['Trig equations that become quadratics', 'quadratic-in-cos-or-sin', 'long-quadratic-trig-equation-then-transformed'],
  ],
  'P1.11': [
    ['Magnitude, direction and unit vectors', 'magnitude-and-direction', 'unit-vector', 'components-from-magnitude-direction'],
    ['Adding vectors and parallel vectors', 'parallel-vectors', 'vector-combination'],
    ['Position vectors', 'fourth-vertex-parallelogram', 'distance-position-vectors'],
  ],
  'P1.12': [
    ['Differentiating from first principles', 'first-principles-cubic', 'chord-gradient-quadratic'],
    ['Differentiating powers of x', 'rewrite-fraction-then-differentiate', 'expand-then-differentiate', 'find-constant-from-gradient', 'second-derivative'],
    ['Tangents and normals', 'normal-equation', 'tangent-equation'],
    ['Stationary points of a cubic', 'stationary-points-cubic', 'long-cubic-stationary-points-and-tangent'],
  ],
  'P1.13': [
    ['Integrating powers of x', 'integrate-split-fraction', 'integrate-expand-divide', 'integrate-fractional-negative', 'integrate-polynomial'],
    ['Finding a curve from its gradient', 'find-curve-fractional', 'find-curve-from-gradient'],
    ['Definite integrals', 'definite-fractional-powers', 'definite-polynomial'],
    ['Area under a curve', 'area-below-axis-quadratic', 'area-cubic-two-regions', 'area-under-quadratic', 'long-cubic-stationary-points-and-area'],
    ['Area between a curve and a line', 'area-between-line-and-curve', 'area-curve-chord-axis', 'stretch-tangent-meets-cubic-again'],
  ],
  'P1.14': [
    ['Exponential graphs', 'exponential-graph-crossings', 'exponential-graph-features'],
    ['Gradient of an exponential', 'gradient-at-ln-point', 'rate-of-change-exponential-model', 'differentiate-ekx'],
    ['Logs and index form', 'log-to-index-form', 'ln-and-e-inverse-equations', 'evaluate-logarithms'],
    ['Laws of logs', 'log-equation-using-laws', 'logs-in-terms-of-p-and-q', 'write-as-single-log'],
    ['Solving exponential equations', 'exponentials-both-sides', 'solve-a-to-the-x'],
    ['Log graphs', 'reduce-to-linear-form', 'log-graph-power-law', 'log-graph-exponential-model'],
    ['Exponential models', 'exponential-growth-model', 'cooling-model', 'depreciation-and-compound-growth', 'long-exponential-model'],
  ],
  'P2.1': [['Partial fractions', 'partial-fractions-three-or-repeated', 'partial-fractions-two-linear']],
  'P2.2': [
    ['Composite functions', 'composite-functions', 'long-exponential-and-log-functions'],
    ['Inverse functions', 'inverse-functions', 'range-and-restricted-inverse'],
    ['Modulus functions', 'modulus-equations', 'long-modulus-graph-line-and-inequality'],
  ],
  'P2.3': [
    ['Recurrence relations', 'recurrence-unknown-constant', 'periodic-sequence'],
    ['Sigma notation', 'sigma-geometric', 'sigma-find-n', 'sigma-arithmetic'],
    ['Arithmetic sequences and series', 'arithmetic-least-n', 'arithmetic-consecutive-terms-in-k', 'arithmetic-from-two-terms'],
    ['Geometric sequences and series', 'geometric-from-two-terms', 'geometric-least-n-logs'],
    ['Series in context', 'geometric-model-growth', 'arithmetic-model-salary', 'geometric-model-bouncing-ball', 'long-arithmetic-versus-geometric-salary'],
  ],
  'P2.4': [
    ['Binomial expansion for any power', 'expand-a-plus-bx', 'product-with-binomial', 'sum-of-two-expansions-validity', 'expand-one-plus-kx', 'coefficient-of-a-given-power'],
    ['Estimating with a binomial expansion', 'approximate-a-surd', 'root-estimate-and-percentage-error', 'square-root-of-a-quotient', 'stretch-binomial-estimate-of-an-integral'],
    ['Partial fractions, then expand', 'partial-fractions-then-expand', 'repeated-factor-partial-fractions-expand'],
  ],
  'P2.5': [
    ['Arcs, sectors and segments', 'segment-area-and-perimeter', 'arc-length-and-sector-area'],
    ['Small angle approximations', 'small-angle-quadratic-approximation', 'small-angle-limit', 'small-angle-approximate-solution'],
  ],
  'P2.6': [
    ['Values of sec, cosec and cot', 'reciprocal-ratios-from-one-ratio', 'exact-sec-cosec-cot'],
    ['Equations with sec, cosec and cot', 'solve-with-sec-cosec-identities', 'solve-simple-reciprocal-equation'],
    ['Graphs of sec, cosec and cot', 'translated-reciprocal-graph', 'transformed-sec-cosec-graph'],
    ['Inverse trig functions', 'arcsin-arccos-function', 'inverse-trig-exact-values'],
  ],
  'P2.7': [
    ['Addition formulae', 'addition-formulae-exact-ratios', 'addition-formulae-exact-surds'],
    ['Double angle formulae', 'double-angle-equations', 'double-angle-exact-values'],
    ['Proving trig identities, then solving', 'prove-double-angle-identity-hence-solve', 'show-equation-is-quadratic-hence-solve', 'prove-compound-identity-hence-solve'],
    ['R cos(θ ± α) and R sin(θ ± α)', 'r-cos-theta-alpha', 'p2.6.r-form-double-angle-radians', 'p2.6.tan-sec-equation-r-form', 'stretch-r-form-reciprocal-and-equation'],
    ['Trig models', 'ferris-wheel-model', 'tide-model-r-form', 'projectile-range-model'],
  ],
  'P2.8': [
    ['Parametric gradients, tangents and normals', 'normal-to-a-parametric-parabola', 'p2.9.parametric-differentiation', 'tangents-parallel-to-the-axes', 'ellipse-tangent-triangle', 'gradient-and-tangent-at-a-point', 'long-parametric-tangent-cartesian-area'],
    ['Parametric to Cartesian equations', 'trig-parametric-to-cartesian', 'rational-parametric-to-cartesian', 'parametric-to-cartesian-polynomial'],
    ['Area under a parametric curve', 'area-under-polynomial-parametric-curve', 'area-with-logs-and-partial-fractions'],
    ['Where parametric curves meet lines', 'parametric-curve-meets-line', 'tangent-meets-curve-again'],
    ['Parametric models', 'parametric-projectile-model', 'parametric-particle-path', 'parametric-closed-path-model'],
  ],
  'P2.9': [['Implicit differentiation', 'implicit-differentiation-tangent', 'implicit-stationary-points']],
  'P2.10': [
    ['Locating roots by change of sign', 'change-of-sign', 'locate-root-integers'],
    ['Iteration', 'iteration-to-root', 'iteration-values'],
    ['Newton–Raphson', 'newton-raphson-transcendental', 'newton-raphson', 'stretch-stationary-point-by-newton-raphson'],
    ['Numerical methods in context', 'numerical-methods-context', 'iteration-in-context'],
  ],
  'P2.11': [
    ['Standard integrals', 'integrate-standard-functions', 'integrate-cos-sec-squared', 'integrate-f-ax-plus-b'],
    ['Exact definite integrals', 'definite-exact-log-exp', 'definite-exact-trig'],
    ['Reverse chain rule', 'reverse-chain-power', 'reverse-chain-f-prime-over-f'],
    ['Integration by substitution', 'substitution-definite', 'substitution-indefinite'],
    ['Integration by parts', 'parts-ln-definite', 'parts-linear-times-exp-or-trig', 'parts-twice', 'long-x-power-ln-x-stationary-point-and-area'],
    ['Integrating with partial fractions', 'partial-fractions-definite', 'partial-fractions-indefinite', 'partial-fractions-repeated-factor'],
    ['Trapezium rule', 'trapezium-rule', 'trapezium-percentage-error', 'p2.10.trapezium-rule-from-data-in-context'],
    ['Integration as the limit of a sum', 'limit-of-sum', 'limit-of-sum-exact', 'rectangle-estimate'],
    ['Separable differential equations', 'separable-de-particular-solution', 'de-separable-particular', 'de-exponential-growth-decay'],
    ['Forming differential equations', 'construct-differential-equation', 'construct-de-find-k', 'construct-de-from-wording'],
    ['Differential equations in context', 'de-newton-cooling', 'de-draining-tank', 'de-population-model'],
  ],
  'P2.12': [['Parallel vectors and combinations in 3D', 'linear-combination-3d', 'parallel-vectors-3d']],
  'SM1.1': [['Sampling methods', 'systematic-sample-and-methods', 'stratified-sample']],
  'SM1.2': [
    ['Mean and standard deviation', 'grouped-mean-sd', 'mean-sd-frequency-table', 'mean-sd-summary-statistics'],
    ['Combining or adding data', 'combined-samples', 'add-a-value'],
  ],
  'SM1.3': [
    ['Histograms', 'histogram-estimate-range', 'histogram-read', 'histogram-frequency-density'],
    ['Outliers', 'outliers-iqr', 'outliers-mean-sd'],
  ],
  'SM1.4': [
    ['Scatter diagrams and correlation', 'scatter-diagram-match-the-pmcc', 'scatter-diagram-two-groups', 'describe-correlation'],
    ['Calculating a correlation coefficient', 'pmcc-with-and-without-an-outlier', 'pmcc-from-summary-statistics', 'pmcc-and-coding', 'sm2.1.pmcc-calculate-interpret'],
    ['Regression lines', 'regression-from-coded', 'decode-a-regression-line', 'regression-interpret-predict', 'sm2.1.regression-line-use-and-misuse'],
  ],
  'SM1.5': [['Venn diagrams and independence', 'mutually-exclusive-or-independent', 'venn-diagram-independence']],
  'SM1.6': [
    ['Binomial probabilities', 'binomial-cumulative', 'binomial-between', 'binomial-model-context', 'binomial-exact', 'long-binomial-model-and-repeated-samples'],
    ['Discrete distributions', 'discrete-two-unknowns', 'discrete-distribution-k', 'long-discrete-function-then-binomial'],
  ],
  'SM1.7': [
    ['Binomial hypothesis tests', 'binomial-test-two-tailed', 'binomial-test-upper', 'binomial-test-lower', 'p-value-and-acceptance-region'],
    ['Critical regions', 'critical-region-two-tail', 'critical-region-one-tail', 'long-binomial-model-and-two-tailed-test'],
  ],
  'SM1.8': [['Units in mechanics', 'derived-quantities', 'force-with-mixed-units', 'unit-conversions']],
  'SM1.9': [
    ['Distance and displacement', 'distance-versus-displacement-turning', 'average-speed-and-velocity'],
    ['Velocity–time graphs', 'velocity-time-unknown-time', 'velocity-time-graph-trapezium'],
    ['Constant acceleration (suvat)', 'vertical-motion-under-gravity', 'suvat-two-stages', 'long-car-overtakes-a-lorry'],
  ],
  'SM1.10': [
    ['Newton’s laws', 'constant-velocity', 'newtons-laws-concepts'],
    ['Vertical motion and tension', 'falling-with-resistance', 'vertical-cable-tension', 'weight-and-g'],
    ['Forces as vectors', 'forces-as-vectors-acceleration', 'vector-forces-acceleration', 'equilibrium-vector-forces'],
    ['Connected particles', 'car-trailer', 'lift', 'long-car-trailer-tow-bar-breaks'],
    ['Pulleys', 'pulley-table', 'pulley-hits-ground', 'pulley-hanging'],
  ],
  'SM1.11': [['Differentiating displacement and velocity', 'displacement-polynomial-in-t', 'long-velocity-quadratic-in-t']],
  'SM2.1': [
    ['Hypothesis tests for correlation', 'pmcc-test-two-tail', 'pmcc-test-one-tail', 'pmcc-from-data-then-test', 'pmcc-critical-region', 'pmcc-smallest-sample-size'],
    ['Exponential and power models from logs', 'exponential-model-log', 'power-model-log', 'linear-or-exponential-model', 'long-exponential-model-and-correlation-test'],
  ],
  'SM2.2': [['Conditional probability', 'venn-three-events-conditional', 'two-way-table-conditional']],
  'SM2.3': [
    ['Finding μ and σ', 'find-mu-sigma', 'find-sigma'],
    ['Normal probabilities', 'normal-probabilities', 'stretch-normal-then-binomial-then-design'],
    ['Hypothesis tests for a normal mean', 'normal-mean-test-two-tail', 'normal-mean-test-one-tail', 'normal-mean-critical-value', 'long-normal-probabilities-and-test-for-mean'],
    ['Choosing a distribution', 'choose-appropriate-distribution', 'choose-distribution'],
  ],
  'SM2.4': [
    ['Moments: rods on supports', 'uniform-rod-on-two-supports', 'one-reaction-a-multiple-of-the-other', 'uniform-plank-seesaw', 'resultant-moment-about-a-pivot'],
    ['Moments: tilting and non-uniform rods', 'non-uniform-rod-on-point-of-tilting', 'how-far-before-the-plank-tilts', 'non-uniform-rod-on-two-ropes'],
    ['Ladders', 'ladder-limiting-equilibrium', 'how-far-up-the-ladder'],
  ],
  'SM2.5': [
    ['Resolving forces', 'equilibrium-string-horizontal-force', 'sm2.7.three-forces-unknown-force-and-angle', 'sm2.7.two-strings-equilibrium', 'resultant-of-forces', 'sm1.10.resultant-of-forces-at-angles'],
    ['Held on a smooth plane', 'smooth-plane-held', 'sm2.7.smooth-plane-held-by-string'],
    ['Moving on an inclined plane', 'rough-plane-sliding-down', 'rough-plane-projected-up', 'sm2.7.pulled-up-rough-plane', 'sm2.7.up-rough-plane-and-back-down', 'long-projected-up-a-rough-slope', 'smooth-plane-released'],
    ['Friction with an angled pull', 'rough-ground-angled-pull', 'sm2.7.rope-at-angle-on-rough-floor'],
    ['Limiting equilibrium on a rough plane', 'limiting-friction-plane', 'sm2.7.horizontal-force-rough-plane', 'sm2.7.friction-range-equilibrium', 'sm2.7.string-over-peg-limiting'],
  ],
  'SM2.6': [['Projectiles', 'projection-at-an-angle', 'projectile-clearing-a-wall', 'horizontal-projection', 'long-projectile-from-a-cliff', 'stretch-speed-to-hit-a-target']],
  'SM2.7': [['Connected particles with friction or slopes', 'rough-table-pulley-force', 'connected-plane-pulley', 'two-inclined-planes-pulley', 'long-plane-pulley-hits-ground', 'sm2.5.long-rough-table-and-hanging-particle']],
  'SM2.8': [
    ['Projectiles with vectors', 'projectile-through-a-point', 'projectile-vectors-from-a-cliff', 'projectile-direction-of-motion', 'projectile-path-clears-wall', 'two-projectiles-collide', 'projectile-velocity-position-vectors'],
    ['Differentiating position vectors', 'differentiating-position-vectors', 'trig-position-vector', 'acceleration-parallel-to-a-vector'],
    ['Integrating acceleration vectors', 'integrate-acceleration-vector', 'variable-force-vector', 'long-velocity-vector-calculus'],
    ['Constant velocity and acceleration with vectors', 'constant-acceleration-vectors', 'constant-velocity-position-vectors'],
  ],
};

/** Groups with full question type ids; the first id is the one to ask. */
export const SKILL_GROUPS: { name: string; types: string[] }[] = Object.entries(GROUPS).flatMap(([chapter, groups]) =>
  groups.map(([name, ...types]) => ({ name, types: types.map((t) => (t.includes('.') ? t : `${(chapter as ChapterRef).toLowerCase()}.${t}`)) })),
);
