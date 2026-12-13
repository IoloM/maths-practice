/** Fixed questions: extra written proofs for chapters that needed more practice. */
import { md } from '../../engine/templates/helpers';
import { selfQ } from './helpers';

const TRIG = { spec: ['P5.8' as const, 'P5.5' as const, 'P5.4' as const], chapter: 'P2.6' as const, level: 'A2' as const, family: 'fx.pure.trig-identities', commands: ['Prove' as const] };

export const CHAPTER_EXTRAS = [
  selfQ({ ...TRIG, id: 'fx.pure.prove-tan-plus-cot', title: 'Prove tan θ + cot θ ≡ sec θ cosec θ', tags: ['proof', 'identities', 'sec', 'cosec', 'cot'], difficulty: 3,
    prompt: md`Prove that $\tan\theta + \cot\theta \equiv \sec\theta\operatorname{cosec}\theta$, $\;\theta \neq \left(90n\right)^{\circ}$, $n \in \mathbb{Z}$.`,
    model: md`$\tan\theta + \cot\theta = \dfrac{\sin\theta}{\cos\theta} + \dfrac{\cos\theta}{\sin\theta} = \dfrac{\sin^{2}\theta + \cos^{2}\theta}{\sin\theta\cos\theta} = \dfrac{1}{\sin\theta\cos\theta} = \dfrac{1}{\cos\theta} \times \dfrac{1}{\sin\theta} = \sec\theta\operatorname{cosec}\theta$.`,
    points: ['M1 Writes tan θ and cot θ in terms of sin θ and cos θ', 'M1 Combines into a single fraction with denominator sin θ cos θ', 'A1* Uses sin²θ + cos²θ = 1 and reaches sec θ cosec θ with every step shown'],
    hints: ['Start with the left-hand side and change everything into sin θ and cos θ.', 'Put the two fractions over a common denominator.', 'What is sin²θ + cos²θ?'] }),
  selfQ({ ...TRIG, id: 'fx.pure.prove-sec-minus-tan-squared', title: 'Prove (sec θ − tan θ)² ≡ (1 − sin θ)/(1 + sin θ)', tags: ['proof', 'identities', 'sec', 'tan', 'difference of two squares'], difficulty: 4,
    prompt: md`Prove that $\left(\sec\theta - \tan\theta\right)^{2} \equiv \dfrac{1 - \sin\theta}{1 + \sin\theta}$, $\;\theta \neq \left(180n + 90\right)^{\circ}$, $n \in \mathbb{Z}$.`,
    model: md`$\left(\sec\theta - \tan\theta\right)^{2} = \left(\dfrac{1}{\cos\theta} - \dfrac{\sin\theta}{\cos\theta}\right)^{2} = \dfrac{\left(1 - \sin\theta\right)^{2}}{\cos^{2}\theta}$. Since $\cos^{2}\theta = 1 - \sin^{2}\theta = \left(1 - \sin\theta\right)\left(1 + \sin\theta\right)$, this is $\dfrac{\left(1 - \sin\theta\right)^{2}}{\left(1 - \sin\theta\right)\left(1 + \sin\theta\right)} = \dfrac{1 - \sin\theta}{1 + \sin\theta}$.`,
    points: ['M1 Writes sec θ and tan θ in terms of sin θ and cos θ', 'A1 Reaches (1 − sin θ)²/cos²θ', 'M1 Uses cos²θ = 1 − sin²θ and factorises it as (1 − sin θ)(1 + sin θ)', 'A1* Cancels to reach the right-hand side with every step shown'],
    hints: ['Write sec θ − tan θ as a single fraction over cos θ.', 'Square it: the denominator is cos²θ, which you can write in terms of sin θ.', '1 − sin²θ is a difference of two squares.'] }),
];
