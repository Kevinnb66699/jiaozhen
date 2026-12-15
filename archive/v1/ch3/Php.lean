-- 抽屉原理（不带 Mathlib）：n+1 个东西放进 n 个抽屉，总有两个在同一个抽屉
theorem php : ∀ (n : Nat) (f : Nat → Nat), (∀ i, i ≤ n → f i < n) → ∃ i j, i < j ∧ j ≤ n ∧ f i = f j := by
  intro n
  induction n with
  | zero => intro f h; have := h 0 (Nat.le_refl 0); omega
  | succ n ih =>
    intro f h
    cases (inferInstance : Decidable (∃ i, i ≤ n ∧ f i = f (n+1))) with
    | isTrue hv =>
      obtain ⟨i, hi, he⟩ := hv
      exact ⟨i, n+1, by omega, Nat.le_refl _, he⟩
    | isFalse hv =>
      have hne : ∀ i, i ≤ n → f i ≠ f (n+1) := fun i hi he => hv ⟨i, hi, he⟩
      let g := fun i => if f i < f (n+1) then f i else f i - 1
      have hg : ∀ i, i ≤ n → g i < n := by
        intro i hi
        have h1 := h i (by omega)
        have h2 := h (n+1) (Nat.le_refl _)
        have h3 := hne i hi
        simp only [g]
        split <;> omega
      obtain ⟨i, j, hij, hj, he⟩ := ih g hg
      refine ⟨i, j, hij, by omega, ?_⟩
      have h3 := hne i (by omega)
      have h4 := hne j hj
      simp only [g] at he
      split at he <;> split at he <;> omega

-- 367 个人（编号 0 到 366），每人的生日是一年 366 天里的一天：一定有两个人同一天生日
theorem birthday (b : Nat → Nat) (hb : ∀ i, i ≤ 366 → b i < 366) : ∃ i j, i < j ∧ j ≤ 366 ∧ b i = b j :=
  php 366 b hb

#print axioms birthday
