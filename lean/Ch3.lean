/-
  《较真》第三章“说服较真”的全部判定。由 build/gen-ch3.mjs 生成，请勿手改。
  只用 Lean 核心库，不需要 Mathlib。
-/
namespace Jiaozhen.Ch3

/-- 抽屉原理：0 到 n 号共 n + 1 个人，每人的 f i 都小于 n（落在 n 个抽屉里），就一定有两人落在同一个抽屉。
    对任何 n 都成立，用归纳法证明。第 21 关（生日）和第 24 关（钥匙和门）都用它。 -/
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
      -- 第 n+1 个人的抽屉里没有别人：把它拿掉，比它大的抽屉往前挪一格，剩下 n 个人落在 n - 1 个抽屉里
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

-- ===== L21 生日：礼堂里一定有两人同一天生日。 =====
namespace L21

/-- 一种情况：礼堂里几个人（people），一年里每个月几天（lens，按闰年算）。 -/
structure W where
  people : Nat
  lens : List Nat

/-- 一年一共几天 -/
def yearLen (s : W) : Nat := s.lens.foldl (· + ·) 0
/-- 生日排法 b 说得通：每个人（0 到 people - 1 号）的生日都是一年里的某一天 -/
def Fits (s : W) (b : Nat → Nat) : Prop := ∀ i, i < s.people → b i < yearLen s
/-- 有两个人是同一天过生日 -/
def SameDay (s : W) (b : Nat → Nat) : Prop := ∃ i j, i < j ∧ j < s.people ∧ b i = b j
/-- 结论：不管生日怎么排，都一定有两人同一天生日 -/
def Concl (s : W) : Prop := ∀ b, Fits s b → SameDay s b

-- 过关后给玩家看的证明
-- 礼堂里 367 个人，编成 0 到 366 号
-- b i：i 号的生日是一年里的第几天（从 0 数）
-- h：一年最多 366 天，每人的生日都在里面
theorem birthday (b : Nat → Nat)
    (h : ∀ i, i ≤ 366 → b i < 366) :
    ∃ i j, i < j ∧ j ≤ 366 ∧ b i = b j :=
  php 366 b h  -- 抽屉原理

-- 理由卡
abbrev c1 (w : W) : Prop := w.people = 367  -- 礼堂里有 367 个人
abbrev c2 (w : W) : Prop := yearLen w ≤ 366  -- 一年最多有 366 天
abbrev c3 (w : W) : Prop := yearLen w = 365  -- 一年有 365 天
abbrev c4 (w : W) : Prop := w.lens.length = 12  -- 一年有 12 个月
abbrev c5 (w : W) : Prop := ∀ d ∈ w.lens, d ≤ 31  -- 每个月最多有 31 天
abbrev c6 (w : W) : Prop := ∀ d ∈ w.lens, d = 30  -- 每个月都有 30 天

-- 用到的几种情况
def real : W := ⟨367, [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]⟩
def w372 : W := ⟨367, List.replicate 12 31⟩
def w366 : W := ⟨366, [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]⟩

theorem w372_fits : Fits w372 id := by
  intro i hi
  have hp : w372.people = 367 := rfl
  have hy : yearLen w372 = 372 := by decide
  show i < yearLen w372
  omega
theorem w372_none : ¬ SameDay w372 id := by
  rintro ⟨i, j, hij, _, he⟩
  simp only [id] at he
  omega
theorem w366_fits : Fits w366 id := by
  intro i hi
  have hp : w366.people = 366 := rfl
  have hy : yearLen w366 = 366 := by decide
  show i < yearLen w366
  omega
theorem w366_none : ¬ SameDay w366 id := by
  rintro ⟨i, j, hij, _, he⟩
  simp only [id] at he
  omega

/-- 够用的理由：“礼堂里有 367 个人”、“一年最多有 366 天”，不管情况是什么样，结论都成立 -/
theorem enough (s : W) (h_c1 : c1 s) (h_c2 : c2 s) : Concl s := by
  intro b fits
  have hp : s.people = 367 := h_c1
  have hy : yearLen s ≤ 366 := h_c2
  obtain ⟨i, j, hij, hj, he⟩ := birthday b (fun i hi => by
    have := fits i (by omega)
    omega)
  exact ⟨i, j, hij, by omega, he⟩

/-- 场景说了什么：就是 real 这种情况 -/
abbrev Known (w : W) : Prop := w = real

-- 每张卡：场景说过的（known）、和场景矛盾的（false）、场景没说的（unsure）
theorem c1_known : ∀ w, Known w → c1 w := by intro w h; subst h; decide
theorem c2_known : ∀ w, Known w → c2 w := by intro w h; subst h; decide
theorem c3_false : ∀ w, Known w → ¬ c3 w := by intro w h; subst h; decide
theorem c4_known : ∀ w, Known w → c4 w := by intro w h; subst h; decide
theorem c5_known : ∀ w, Known w → c5 w := by intro w h; subst h; decide
theorem c6_false : ∀ w, Known w → ¬ c6 w := by intro w h; subst h; decide

/-- 真实情况下结论成立 -/
theorem claim_known : ∀ w, Known w → Concl w := by
  intro w h; subst h
  exact enough real (by decide) (by decide)

-- 每种挑法（只含对的卡）：理由够不够
theorem s_c1 : ¬ (∀ w : W, c1 w → Concl w) :=
  fun h => (fun hc => w372_none (hc id w372_fits)) (h w372 (by decide))
theorem s_c1_c2 : ∀ w : W, c1 w → c2 w → Concl w :=
  fun w h_c1 h_c2 => enough w h_c1 h_c2
theorem s_c1_c2_c4 : ∀ w : W, c1 w → c2 w → c4 w → Concl w :=
  fun w h_c1 h_c2 _ => enough w h_c1 h_c2
theorem s_c1_c2_c5 : ∀ w : W, c1 w → c2 w → c5 w → Concl w :=
  fun w h_c1 h_c2 _ => enough w h_c1 h_c2
theorem s_c1_c4 : ¬ (∀ w : W, c1 w → c4 w → Concl w) :=
  fun h => (fun hc => w372_none (hc id w372_fits)) (h w372 (by decide) (by decide))
theorem s_c1_c4_c5 : ¬ (∀ w : W, c1 w → c4 w → c5 w → Concl w) :=
  fun h => (fun hc => w372_none (hc id w372_fits)) (h w372 (by decide) (by decide) (by decide))
theorem s_c1_c5 : ¬ (∀ w : W, c1 w → c5 w → Concl w) :=
  fun h => (fun hc => w372_none (hc id w372_fits)) (h w372 (by decide) (by decide))
theorem s_c2 : ¬ (∀ w : W, c2 w → Concl w) :=
  fun h => (fun hc => w366_none (hc id w366_fits)) (h w366 (by decide))
theorem s_c2_c4 : ¬ (∀ w : W, c2 w → c4 w → Concl w) :=
  fun h => (fun hc => w366_none (hc id w366_fits)) (h w366 (by decide) (by decide))
theorem s_c2_c4_c5 : ¬ (∀ w : W, c2 w → c4 w → c5 w → Concl w) :=
  fun h => (fun hc => w366_none (hc id w366_fits)) (h w366 (by decide) (by decide) (by decide))
theorem s_c2_c5 : ¬ (∀ w : W, c2 w → c5 w → Concl w) :=
  fun h => (fun hc => w366_none (hc id w366_fits)) (h w366 (by decide) (by decide))
theorem s_c4 : ¬ (∀ w : W, c4 w → Concl w) :=
  fun h => (fun hc => w372_none (hc id w372_fits)) (h w372 (by decide))
theorem s_c4_c5 : ¬ (∀ w : W, c4 w → c5 w → Concl w) :=
  fun h => (fun hc => w372_none (hc id w372_fits)) (h w372 (by decide) (by decide))
theorem s_c5 : ¬ (∀ w : W, c5 w → Concl w) :=
  fun h => (fun hc => w372_none (hc id w372_fits)) (h w372 (by decide))
end L21

-- ===== L22 光荣榜：小明这周一定没迟到。 =====
namespace L22

/-- 一种情况：0、1、2 号是小明、小红、小刚；每人这周迟到没有、交没交罚款、上没上光荣榜 -/
structure W where
  late : Nat → Bool
  paid : Nat → Bool
  honor : Nat → Bool

def bits (l : List Bool) (i : Nat) : Bool := l.getD i false
/-- 结论：小明这周没迟到 -/
abbrev Concl (w : W) : Prop := ¬ w.late 0 = true

-- 过关后给玩家看的证明
-- Late、Paid、Honor：迟到了、交了罚款、上了榜
-- h1：迟到的人都交了罚款
-- h2：交了罚款就上不了光荣榜
-- h3：小明（xm）上了光荣榜
theorem honor {P : Type}
    (Late Paid Honor : P → Prop)
    (xm : P)
    (h1 : ∀ x, Late x → Paid x)
    (h2 : ∀ x, Paid x → ¬ Honor x)
    (h3 : Honor xm) : ¬ Late xm :=
  fun hl => h2 xm (h1 xm hl) h3

-- 理由卡
abbrev h1 (w : W) : Prop := ∀ x, x < 3 → w.late x = true → w.paid x = true  -- 迟到的人都交了罚款
abbrev h2 (w : W) : Prop := ∀ x, x < 3 → w.paid x = true → ¬ w.honor x = true  -- 交了罚款就上不了光荣榜
abbrev h3 (w : W) : Prop := w.honor 0 = true  -- 小明上了光荣榜
abbrev h4 (w : W) : Prop := ∀ x, x < 3 → w.paid x = true → w.late x = true  -- 交了罚款的人都迟到了
abbrev h5 (w : W) : Prop := ∀ x, x < 3 → ¬ w.late x = true → w.honor x = true  -- 没迟到的人都上了光荣榜
abbrev h6 (w : W) : Prop := ∀ x, x < 3 → ¬ w.honor x = true → w.paid x = true  -- 没上光荣榜的都交了罚款

-- 用到的几种情况
def kRed : W := ⟨bits [false, false, false], bits [false, true, false], bits [true, false, false]⟩
def kAll : W := ⟨bits [false, false, false], bits [false, false, false], bits [true, true, true]⟩
def kGang : W := ⟨bits [false, false, false], bits [false, false, false], bits [true, true, false]⟩
def kHong : W := ⟨bits [false, false, true], bits [false, false, true], bits [true, false, false]⟩
def kLate2 : W := ⟨bits [false, true, true], bits [false, true, true], bits [true, false, false]⟩
def noC : W := ⟨bits [true, false, false], bits [true, false, false], bits [false, true, true]⟩
def noB : W := ⟨bits [true, false, false], bits [true, false, false], bits [true, true, true]⟩
def noA : W := ⟨bits [true, false, false], bits [false, true, false], bits [true, false, true]⟩

/-- 够用的理由：“迟到的人都交了罚款”、“交了罚款就上不了光荣榜”、“小明上了光荣榜”，不管情况是什么样，结论都成立 -/
theorem enough (w : W) (h_h1 : h1 w) (h_h2 : h2 w) (h_h3 : h3 w) : Concl w := fun hl =>
  honor (fun x => x < 3 ∧ w.late x = true) (fun x => x < 3 ∧ w.paid x = true) (fun x => w.honor x = true) 0
    (fun x ⟨hx, h⟩ => ⟨hx, h_h1 x hx h⟩) (fun x ⟨hx, h⟩ => h_h2 x hx h) h_h3 ⟨by decide, hl⟩

/-- 场景说了什么：“迟到的人都交了罚款”、“交了罚款就上不了光荣榜”、“小明上了光荣榜” -/
abbrev Known (w : W) : Prop := h1 w ∧ h2 w ∧ h3 w

-- 每张卡：场景说过的（known）、和场景矛盾的（false）、场景没说的（unsure）
theorem h1_known : ∀ w, Known w → h1 w := fun _ h => h.1
theorem h2_known : ∀ w, Known w → h2 w := fun _ h => h.2.1
theorem h3_known : ∀ w, Known w → h3 w := fun _ h => h.2.2
theorem h4_unsure : (Known kRed ∧ ¬ h4 kRed) ∧ (Known kAll ∧ h4 kAll) :=
  ⟨⟨by decide, by decide⟩, ⟨by decide, by decide⟩⟩
theorem h5_unsure : (Known kGang ∧ ¬ h5 kGang) ∧ (Known kAll ∧ h5 kAll) :=
  ⟨⟨by decide, by decide⟩, ⟨by decide, by decide⟩⟩
theorem h6_unsure : (Known kHong ∧ ¬ h6 kHong) ∧ (Known kLate2 ∧ h6 kLate2) :=
  ⟨⟨by decide, by decide⟩, ⟨by decide, by decide⟩⟩

/-- 场景说的推得出结论 -/
theorem claim_known : ∀ w, Known w → Concl w := fun w h => enough w h.1 h.2.1 h.2.2

-- 每种挑法（只含对的卡）：理由够不够
theorem s_h1 : ¬ (∀ w : W, h1 w → Concl w) :=
  fun h => (by decide : ¬ Concl noC) (h noC (by decide))
theorem s_h1_h2 : ¬ (∀ w : W, h1 w → h2 w → Concl w) :=
  fun h => (by decide : ¬ Concl noC) (h noC (by decide) (by decide))
theorem s_h1_h2_h3 : ∀ w : W, h1 w → h2 w → h3 w → Concl w :=
  fun w h_h1 h_h2 h_h3 => enough w h_h1 h_h2 h_h3
theorem s_h1_h3 : ¬ (∀ w : W, h1 w → h3 w → Concl w) :=
  fun h => (by decide : ¬ Concl noB) (h noB (by decide) (by decide))
theorem s_h2 : ¬ (∀ w : W, h2 w → Concl w) :=
  fun h => (by decide : ¬ Concl noC) (h noC (by decide))
theorem s_h2_h3 : ¬ (∀ w : W, h2 w → h3 w → Concl w) :=
  fun h => (by decide : ¬ Concl noA) (h noA (by decide) (by decide))
theorem s_h3 : ¬ (∀ w : W, h3 w → Concl w) :=
  fun h => (by decide : ¬ Concl noB) (h noB (by decide))
end L22

-- ===== L23 倒垃圾：一定有人倒了至少 11 次垃圾。 =====
namespace L23

/-- 一种情况：几个人倒过垃圾（0 到 people - 1 号），每人倒了几次，这个月几天 -/
structure W where
  people : Nat
  count : Nat → Nat
  days : Nat

def nums (l : List Nat) (i : Nat) : Nat := l.getD i 0
/-- total n k：0 到 k - 1 号一共倒了几次 -/
def total (n : Nat → Nat) : Nat → Nat
  | 0 => 0
  | k + 1 => total n k + n k
/-- 结论：有人倒了至少 11 次 -/
abbrev Concl (w : W) : Prop := ∃ i, i < w.people ∧ 11 ≤ w.count i

-- 过关后给玩家看的证明
-- n i：i 号倒了几次（0、1、2 号是三个人）
-- total n 3：三个人一共倒了几次
theorem trash (n : Nat → Nat)
    (h : total n 3 = 31) :
    ∃ i, i < 3 ∧ 11 ≤ n i := by
  -- 把 total 展开：n 0 + n 1 + n 2 = 31
  simp only [total] at h
  by_cases h0 : 11 ≤ n 0
  · exact ⟨0, by omega, h0⟩
  by_cases h1 : 11 ≤ n 1
  · exact ⟨1, by omega, h1⟩
  exact ⟨2, by omega, by omega⟩

-- 理由卡
abbrev t1 (w : W) : Prop := total w.count w.people = 31  -- 一共倒了 31 次
abbrev t2 (w : W) : Prop := w.people = 3  -- 只有这三个人倒过垃圾
abbrev t3 (w : W) : Prop := w.days = 31  -- 一月有 31 天
abbrev t4 (w : W) : Prop := ∀ i, i < w.people → w.count i = w.count 0  -- 每人倒的次数一样多
abbrev t5 (w : W) : Prop := ∀ i, i < w.people → w.count i ≤ w.count 0  -- 小明倒得最多
abbrev t6 (w : W) : Prop := ∀ i, i < w.people → 1 ≤ w.count i  -- 每个人都倒过垃圾

-- 用到的几种情况
def kA : W := ⟨3, nums [11, 10, 10], 31⟩
def kB : W := ⟨3, nums [10, 11, 10], 31⟩
def kC : W := ⟨3, nums [16, 15, 0], 31⟩
def w4 : W := ⟨4, nums [8, 8, 8, 7], 31⟩
def w30 : W := ⟨3, nums [10, 10, 10], 31⟩

/-- 够用的理由：“一共倒了 31 次”、“只有这三个人倒过垃圾”，不管情况是什么样，结论都成立 -/
theorem enough (w : W) (h_t1 : t1 w) (h_t2 : t2 w) : Concl w := by
  have hb : w.people = 3 := h_t2
  have ha : total w.count w.people = 31 := h_t1
  rw [hb] at ha
  obtain ⟨i, hi, h⟩ := trash w.count ha
  exact ⟨i, by omega, h⟩

/-- 场景说了什么：“一共倒了 31 次”、“只有这三个人倒过垃圾”、“一月有 31 天” -/
abbrev Known (w : W) : Prop := t1 w ∧ t2 w ∧ t3 w

-- 每张卡：场景说过的（known）、和场景矛盾的（false）、场景没说的（unsure）
theorem t1_known : ∀ w, Known w → t1 w := fun _ h => h.1
theorem t2_known : ∀ w, Known w → t2 w := fun _ h => h.2.1
theorem t3_known : ∀ w, Known w → t3 w := fun _ h => h.2.2
theorem t4_false : ∀ w, Known w → ¬ t4 w := by
  intro w ⟨h31, h3, _⟩ e
  have hb : w.people = 3 := h3
  have ha : total w.count w.people = 31 := h31
  rw [hb] at ha
  have e1 := e 1 (by omega)
  have e2 := e 2 (by omega)
  simp only [total] at ha
  omega
theorem t4_example : Known kA ∧ ¬ t4 kA := ⟨by decide, by decide⟩
theorem t5_unsure : (Known kB ∧ ¬ t5 kB) ∧ (Known kA ∧ t5 kA) :=
  ⟨⟨by decide, by decide⟩, ⟨by decide, by decide⟩⟩
theorem t6_unsure : (Known kC ∧ ¬ t6 kC) ∧ (Known kA ∧ t6 kA) :=
  ⟨⟨by decide, by decide⟩, ⟨by decide, by decide⟩⟩

/-- 场景说的推得出结论 -/
theorem claim_known : ∀ w, Known w → Concl w := fun w h => enough w h.1 h.2.1

-- 每种挑法（只含对的卡）：理由够不够
theorem s_t1 : ¬ (∀ w : W, t1 w → Concl w) :=
  fun h => (by decide : ¬ Concl w4) (h w4 (by decide))
theorem s_t1_t2 : ∀ w : W, t1 w → t2 w → Concl w :=
  fun w h_t1 h_t2 => enough w h_t1 h_t2
theorem s_t1_t2_t3 : ∀ w : W, t1 w → t2 w → t3 w → Concl w :=
  fun w h_t1 h_t2 _ => enough w h_t1 h_t2
theorem s_t1_t3 : ¬ (∀ w : W, t1 w → t3 w → Concl w) :=
  fun h => (by decide : ¬ Concl w4) (h w4 (by decide) (by decide))
theorem s_t2 : ¬ (∀ w : W, t2 w → Concl w) :=
  fun h => (by decide : ¬ Concl w30) (h w30 (by decide))
theorem s_t2_t3 : ¬ (∀ w : W, t2 w → t3 w → Concl w) :=
  fun h => (by decide : ¬ Concl w30) (h w30 (by decide) (by decide))
theorem s_t3 : ¬ (∀ w : W, t3 w → Concl w) :=
  fun h => (by decide : ¬ Concl w4) (h w4 (by decide))
end L23

-- ===== L24 钥匙和门：至少有一扇门，三把钥匙都打不开。 =====
namespace L24

/-- 一种情况：几把钥匙（0 到 keys - 1 号）、几扇门（0 到 doors - 1 号），opens k d：k 号钥匙能不能开 d 号门 -/
structure W where
  keys : Nat
  doors : Nat
  opens : Nat → Nat → Bool

def grid (rows : List (List Bool)) (k d : Nat) : Bool := (rows.getD k []).getD d false
/-- 结论：有一扇门，哪把钥匙都打不开 -/
abbrev Concl (w : W) : Prop := ∃ d, d < w.doors ∧ ∀ k, k < w.keys → w.opens k d = false

/-- 钥匙比门少，每把钥匙最多开一扇门，就一定有一扇门哪把钥匙都打不开（对任何几把钥匙、几扇门都成立）。 -/
theorem locked (keys doors : Nat) (opens : Nat → Nat → Bool) (hlt : keys < doors)
    (one : ∀ k, k < keys → ∀ d₁, d₁ < doors → ∀ d₂, d₂ < doors → opens k d₁ = true → opens k d₂ = true → d₁ = d₂) :
    ∃ d, d < doors ∧ ∀ k, k < keys → opens k d = false := by
  apply Classical.byContradiction
  intro hno
  -- 反过来假设每扇门都有钥匙能开
  have hall : ∀ d, d < doors → ∃ k, k < keys ∧ opens k d = true := by
    intro d hd
    apply Classical.byContradiction
    intro hk
    apply hno
    refine ⟨d, hd, fun k hk' => ?_⟩
    cases h : opens k d
    · rfl
    · exact absurd ⟨k, hk', h⟩ hk
  -- 每扇门挑一把能开它的钥匙：f d 是那把钥匙的号
  let f := fun d => if hd : d < doors then Classical.choose (hall d hd) else 0
  have spec : ∀ d (hd : d < doors), f d < keys ∧ opens (f d) d = true := by
    intro d hd
    have := Classical.choose_spec (hall d hd)
    simp only [f, hd, dite_true]
    exact this
  -- 前 keys + 1 扇门落在 keys 把钥匙上：有两扇门挑到了同一把钥匙（抽屉原理）
  obtain ⟨i, j, hij, hj, he⟩ := php keys f (fun i hi => (spec i (by omega)).1)
  have si := spec i (by omega)
  have sj := spec j (by omega)
  rw [he] at si
  -- 这把钥匙开了两扇不同的门，和“最多开一扇”矛盾
  have := one (f j) sj.1 i (by omega) j (by omega) si.2 sj.2
  omega

-- 过关后给玩家看的证明
-- 钥匙 0、1、2 号，门 0 到 3 号
-- opens k d：k 号钥匙能开 d 号门吗
-- one：每把钥匙最多开一扇门
theorem keys34
    (opens : Nat → Nat → Bool)
    (one : ∀ k < 3, ∀ d₁ < 4, ∀ d₂ < 4,
      opens k d₁ → opens k d₂ →
      d₁ = d₂) :
    ∃ d < 4, ∀ k < 3,
      opens k d = false :=
  locked 3 4 opens (by decide) one

-- 理由卡
abbrev k1 (w : W) : Prop := ∀ k, k < w.keys → ∀ d₁, d₁ < w.doors → ∀ d₂, d₂ < w.doors → w.opens k d₁ = true → w.opens k d₂ = true → d₁ = d₂  -- 每把钥匙最多开一扇门
abbrev k2 (w : W) : Prop := w.doors = 4  -- 楼里有四扇门
abbrev k3 (w : W) : Prop := w.keys = 3  -- 钥匙只有三把
abbrev k4 (w : W) : Prop := ∃ k, k < w.keys ∧ ∀ d, d < w.doors → w.opens k d = true  -- 有一把钥匙能开所有门
abbrev k5 (w : W) : Prop := w.opens 0 0 = true  -- 钥匙 A 能开 1 号门
abbrev k6 (w : W) : Prop := ∀ k, k < w.keys → ∃ d, d < w.doors ∧ w.opens k d = true  -- 每把钥匙都能开一扇门

-- 用到的几种情况
def kDiag : W := ⟨3, 4, grid [[true, false, false, false], [false, true, false, false], [false, false, true, false]]⟩
def kShift : W := ⟨3, 4, grid [[false, true, false, false], [false, false, true, false], [false, false, false, true]]⟩
def kNoC : W := ⟨3, 4, grid [[true, false, false, false], [false, true, false, false], [false, false, false, false]]⟩
def kd4 : W := ⟨4, 4, grid [[true, false, false, false], [false, true, false, false], [false, false, true, false], [false, false, false, true]]⟩
def kd3 : W := ⟨3, 3, grid [[true, false, false], [false, true, false], [false, false, true]]⟩
def kdA : W := ⟨3, 4, grid [[true, true, true, true], [false, false, false, false], [false, false, false, false]]⟩

/-- 够用的理由：“每把钥匙最多开一扇门”、“楼里有四扇门”、“钥匙只有三把”，不管情况是什么样，结论都成立 -/
theorem enough (w : W) (h_k1 : k1 w) (h_k2 : k2 w) (h_k3 : k3 w) : Concl w := by
  have hd : w.doors = 4 := h_k2
  have hk : w.keys = 3 := h_k3
  obtain ⟨d, hd', h⟩ := keys34 w.opens (fun k hk' d₁ h₁ d₂ h₂ => h_k1 k (by omega) d₁ (by omega) d₂ (by omega))
  exact ⟨d, by omega, fun k hk' => h k (by omega)⟩

/-- 场景说了什么：“每把钥匙最多开一扇门”、“楼里有四扇门”、“钥匙只有三把” -/
abbrev Known (w : W) : Prop := k1 w ∧ k2 w ∧ k3 w

-- 每张卡：场景说过的（known）、和场景矛盾的（false）、场景没说的（unsure）
theorem k1_known : ∀ w, Known w → k1 w := fun _ h => h.1
theorem k2_known : ∀ w, Known w → k2 w := fun _ h => h.2.1
theorem k3_known : ∀ w, Known w → k3 w := fun _ h => h.2.2
theorem k4_false : ∀ w, Known w → ¬ k4 w := by
  rintro w ⟨one, hd, _⟩ ⟨k, hk, h⟩
  have hb : w.doors = 4 := hd
  have := one k hk 0 (by omega) 1 (by omega) (h 0 (by omega)) (h 1 (by omega))
  omega
theorem k4_example : Known kDiag ∧ ¬ k4 kDiag := ⟨by decide, by decide⟩
theorem k5_unsure : (Known kShift ∧ ¬ k5 kShift) ∧ (Known kDiag ∧ k5 kDiag) :=
  ⟨⟨by decide, by decide⟩, ⟨by decide, by decide⟩⟩
theorem k6_unsure : (Known kNoC ∧ ¬ k6 kNoC) ∧ (Known kDiag ∧ k6 kDiag) :=
  ⟨⟨by decide, by decide⟩, ⟨by decide, by decide⟩⟩

/-- 场景说的推得出结论 -/
theorem claim_known : ∀ w, Known w → Concl w := fun w h => enough w h.1 h.2.1 h.2.2

-- 每种挑法（只含对的卡）：理由够不够
theorem s_k1 : ¬ (∀ w : W, k1 w → Concl w) :=
  fun h => (by decide : ¬ Concl kd4) (h kd4 (by decide))
theorem s_k1_k2 : ¬ (∀ w : W, k1 w → k2 w → Concl w) :=
  fun h => (by decide : ¬ Concl kd4) (h kd4 (by decide) (by decide))
theorem s_k1_k2_k3 : ∀ w : W, k1 w → k2 w → k3 w → Concl w :=
  fun w h_k1 h_k2 h_k3 => enough w h_k1 h_k2 h_k3
theorem s_k1_k3 : ¬ (∀ w : W, k1 w → k3 w → Concl w) :=
  fun h => (by decide : ¬ Concl kd3) (h kd3 (by decide) (by decide))
theorem s_k2 : ¬ (∀ w : W, k2 w → Concl w) :=
  fun h => (by decide : ¬ Concl kd4) (h kd4 (by decide))
theorem s_k2_k3 : ¬ (∀ w : W, k2 w → k3 w → Concl w) :=
  fun h => (by decide : ¬ Concl kdA) (h kdA (by decide) (by decide))
theorem s_k3 : ¬ (∀ w : W, k3 w → Concl w) :=
  fun h => (by decide : ¬ Concl kd3) (h kd3 (by decide))
end L24

-- ===== L25 握手：记的是单数的人，一定有双数个。 =====
namespace L25

/-- sumTo f n：0 到 n - 1 号的 f 加起来 -/
def sumTo (f : Nat → Nat) : Nat → Nat
  | 0 => 0
  | n + 1 => sumTo f n + f n
/-- oddCount f n：0 到 n - 1 号里，f 是单数的有几个 -/
def oddCount (f : Nat → Nat) : Nat → Nat
  | 0 => 0
  | n + 1 => oddCount f n + f n % 2

/-- 一堆数加起来，和其中单数的个数同单同双 -/
theorem sum_odd (f : Nat → Nat) : ∀ n, sumTo f n % 2 = oddCount f n % 2 := by
  intro n; induction n with
  | zero => rfl
  | succ n ih => simp only [sumTo, oddCount]; omega

theorem sumTo_congr (f g : Nat → Nat) : ∀ n, (∀ i, i < n → f i = g i) → sumTo f n = sumTo g n := by
  intro n; induction n with
  | zero => intro _; rfl
  | succ n ih => intro h; simp only [sumTo]; rw [ih (fun i hi => h i (by omega)), h n (by omega)]

theorem sumTo_add (f g : Nat → Nat) : ∀ n, sumTo (fun i => f i + g i) n = sumTo f n + sumTo g n := by
  intro n; induction n with
  | zero => rfl
  | succ n ih => simp only [sumTo]; rw [ih]; omega

theorem sumTo_zero : ∀ n, sumTo (fun _ => 0) n = 0 := by
  intro n; induction n with
  | zero => rfl
  | succ n ih => simp only [sumTo]; rw [ih]

theorem sumTo_ind (a : Nat) : ∀ n, sumTo (fun i => if i = a then 1 else 0) n = if a < n then 1 else 0 := by
  intro n; induction n with
  | zero => simp [sumTo]
  | succ n ih =>
    simp only [sumTo]; rw [ih]
    by_cases h1 : a < n
    · have h2 : n ≠ a := by omega
      have h3 : a < n + 1 := by omega
      simp [h1, h2, h3]
    · by_cases h2 : n = a
      · subst h2; simp
      · have h3 : ¬ a < n + 1 := by omega
        simp [h1, h2, h3]

/-- deg E i：i 号一共参加了几次握手（E 里有几次含 i） -/
def deg : List (List Nat) → Nat → Nat
  | [], _ => 0
  | g :: E, i => deg E i + (if i ∈ g then 1 else 0)

/-- both E i j：i 号和 j 号一起握了几次 -/
def both : List (List Nat) → Nat → Nat → Nat
  | [], _, _ => 0
  | g :: E, i, j => both E i j + (if i ∈ g ∧ j ∈ g then 1 else 0)

/-- 这次握手正好是在场的两个人（0 到 p - 1 号里两个不同的人） -/
def pairIn (p : Nat) : List Nat → Bool
  | [a, b] => a != b && decide (a < p) && decide (b < p)
  | _ => false

theorem pairIn_spec (p : Nat) (g : List Nat) (h : pairIn p g = true) : ∃ a b, g = [a, b] ∧ a ≠ b ∧ a < p ∧ b < p := by
  match g, h with
  | [a, b], h =>
    simp [pairIn] at h
    exact ⟨a, b, rfl, h.1.1, h.1.2, h.2⟩

/-- 每次握手都是两个人，大家握的次数加起来就是握手次数的两倍 -/
theorem deg_sum (p : Nat) : ∀ E : List (List Nat), (∀ g ∈ E, pairIn p g = true) → sumTo (deg E) p = 2 * E.length := by
  intro E
  induction E with
  | nil =>
    intro _
    have : deg [] = fun _ => 0 := by funext i; rfl
    rw [this, sumTo_zero]; rfl
  | cons g E ih =>
    intro h
    have hE := ih (fun g' hg' => h g' (List.mem_cons_of_mem _ hg'))
    obtain ⟨a, b, rfl, hab, ha, hb⟩ := pairIn_spec p g (h g (List.mem_cons_self ..))
    have hf : deg ([a, b] :: E) = fun i => deg E i + ((if i = a then 1 else 0) + (if i = b then 1 else 0)) := by
      funext i
      simp only [deg, List.mem_cons, List.not_mem_nil, or_false]
      by_cases h1 : i = a <;> by_cases h2 : i = b <;> simp_all
    rw [hf, sumTo_add, sumTo_add, sumTo_ind, sumTo_ind, hE]
    simp [ha, hb]
    omega

def nums (l : List Nat) (i : Nat) : Nat := l.getD i 0

/-- 一种情况：几个人（0 到 people - 1 号），每一次握手是哪几个人，每人记下的次数 -/
structure W where
  people : Nat
  events : List (List Nat)
  wrote : Nat → Nat

/-- 结论：记的是单数的人有双数个 -/
abbrev Concl (w : W) : Prop := oddCount w.wrote w.people % 2 = 0

-- 过关后给玩家看的证明
-- p 个人；E：每次握手是哪几个人
-- r i：i 号记的次数；deg E i：他真握了几次
-- h1：每次都是两个人；h2：每人都记得没错
theorem handshake (p : Nat)
    (E : List (List Nat))
    (r : Nat → Nat)
    (h1 : ∀ g ∈ E, pairIn p g)
    (h2 : ∀ i < p, r i = deg E i) :
    oddCount r p % 2 = 0 := by
  -- 单数的个数和次数之和同单双
  rw [← sum_odd,
    sumTo_congr r (deg E) p h2]
  -- 次数之和是握手次数的两倍
  rw [deg_sum p E h1]
  omega

-- 理由卡
abbrev s1 (w : W) : Prop := ∀ g ∈ w.events, pairIn w.people g = true  -- 每次握手都是两个人握的
abbrev s2 (w : W) : Prop := ∀ i, i < w.people → w.wrote i = deg w.events i  -- 每人记的都是自己握手的次数
abbrev s3 (w : W) : Prop := ∀ i, i < w.people → ∀ j, j < w.people → i < j → both w.events i j ≤ 1  -- 每两个人最多握一次手
abbrev s4 (w : W) : Prop := w.people = 4  -- 一共来了四个人
abbrev s5 (w : W) : Prop := ∀ i, i < w.people → 1 ≤ deg w.events i  -- 每个人都握过手
abbrev s6 (w : W) : Prop := ∀ i, i < w.people → deg w.events i % 2 = 0  -- 每个人握手的次数都是双数

-- 用到的几种情况
def kPair : W := ⟨4, [[0, 1]], nums [1, 1, 0, 0]⟩
def kTwo : W := ⟨4, [[0, 1], [2, 3]], nums [1, 1, 1, 1]⟩
def kPath : W := ⟨4, [[0, 1], [1, 2]], nums [1, 2, 1, 0]⟩
def kRing : W := ⟨4, [[0, 1], [1, 2], [2, 3], [3, 0]], nums [2, 2, 2, 2]⟩
def tri : W := ⟨4, [[0, 1, 2]], nums [1, 1, 1, 0]⟩
def miss : W := ⟨4, [[0, 1], [1, 2]], nums [1, 2, 2, 0]⟩

/-- 够用的理由：“每次握手都是两个人握的”、“每人记的都是自己握手的次数”，不管情况是什么样，结论都成立 -/
theorem enough (w : W) (h_s1 : s1 w) (h_s2 : s2 w) : Concl w := handshake w.people w.events w.wrote h_s1 h_s2

/-- 场景说了什么：“每次握手都是两个人握的”、“每人记的都是自己握手的次数”、“每两个人最多握一次手”、“一共来了四个人” -/
abbrev Known (w : W) : Prop := s1 w ∧ s2 w ∧ s3 w ∧ s4 w

-- 每张卡：场景说过的（known）、和场景矛盾的（false）、场景没说的（unsure）
theorem s1_known : ∀ w, Known w → s1 w := fun _ h => h.1
theorem s2_known : ∀ w, Known w → s2 w := fun _ h => h.2.1
theorem s3_known : ∀ w, Known w → s3 w := fun _ h => h.2.2.1
theorem s4_known : ∀ w, Known w → s4 w := fun _ h => h.2.2.2
theorem s5_unsure : (Known kPair ∧ ¬ s5 kPair) ∧ (Known kTwo ∧ s5 kTwo) :=
  ⟨⟨by decide, by decide⟩, ⟨by decide, by decide⟩⟩
theorem s6_unsure : (Known kPath ∧ ¬ s6 kPath) ∧ (Known kRing ∧ s6 kRing) :=
  ⟨⟨by decide, by decide⟩, ⟨by decide, by decide⟩⟩

/-- 场景说的推得出结论 -/
theorem claim_known : ∀ w, Known w → Concl w := fun w h => enough w h.1 h.2.1

-- 每种挑法（只含对的卡）：理由够不够
theorem s_s1 : ¬ (∀ w : W, s1 w → Concl w) :=
  fun h => (by decide : ¬ Concl miss) (h miss (by decide))
theorem s_s1_s2 : ∀ w : W, s1 w → s2 w → Concl w :=
  fun w h_s1 h_s2 => enough w h_s1 h_s2
theorem s_s1_s2_s3 : ∀ w : W, s1 w → s2 w → s3 w → Concl w :=
  fun w h_s1 h_s2 _ => enough w h_s1 h_s2
theorem s_s1_s2_s4 : ∀ w : W, s1 w → s2 w → s4 w → Concl w :=
  fun w h_s1 h_s2 _ => enough w h_s1 h_s2
theorem s_s1_s3 : ¬ (∀ w : W, s1 w → s3 w → Concl w) :=
  fun h => (by decide : ¬ Concl miss) (h miss (by decide) (by decide))
theorem s_s1_s3_s4 : ¬ (∀ w : W, s1 w → s3 w → s4 w → Concl w) :=
  fun h => (by decide : ¬ Concl miss) (h miss (by decide) (by decide) (by decide))
theorem s_s1_s4 : ¬ (∀ w : W, s1 w → s4 w → Concl w) :=
  fun h => (by decide : ¬ Concl miss) (h miss (by decide) (by decide))
theorem s_s2 : ¬ (∀ w : W, s2 w → Concl w) :=
  fun h => (by decide : ¬ Concl tri) (h tri (by decide))
theorem s_s2_s3 : ¬ (∀ w : W, s2 w → s3 w → Concl w) :=
  fun h => (by decide : ¬ Concl tri) (h tri (by decide) (by decide))
theorem s_s2_s3_s4 : ¬ (∀ w : W, s2 w → s3 w → s4 w → Concl w) :=
  fun h => (by decide : ¬ Concl tri) (h tri (by decide) (by decide) (by decide))
theorem s_s2_s4 : ¬ (∀ w : W, s2 w → s4 w → Concl w) :=
  fun h => (by decide : ¬ Concl tri) (h tri (by decide) (by decide))
theorem s_s3 : ¬ (∀ w : W, s3 w → Concl w) :=
  fun h => (by decide : ¬ Concl tri) (h tri (by decide))
theorem s_s3_s4 : ¬ (∀ w : W, s3 w → s4 w → Concl w) :=
  fun h => (by decide : ¬ Concl tri) (h tri (by decide) (by decide))
theorem s_s4 : ¬ (∀ w : W, s4 w → Concl w) :=
  fun h => (by decide : ¬ Concl tri) (h tri (by decide))
end L25

end Jiaozhen.Ch3

#print axioms Jiaozhen.Ch3.L21.c1_known
#print axioms Jiaozhen.Ch3.L21.c2_known
#print axioms Jiaozhen.Ch3.L21.c3_false
#print axioms Jiaozhen.Ch3.L21.c4_known
#print axioms Jiaozhen.Ch3.L21.c5_known
#print axioms Jiaozhen.Ch3.L21.c6_false
#print axioms Jiaozhen.Ch3.L21.claim_known
#print axioms Jiaozhen.Ch3.L21.s_c1
#print axioms Jiaozhen.Ch3.L21.s_c1_c2
#print axioms Jiaozhen.Ch3.L21.s_c1_c2_c4
#print axioms Jiaozhen.Ch3.L21.s_c1_c2_c5
#print axioms Jiaozhen.Ch3.L21.s_c1_c4
#print axioms Jiaozhen.Ch3.L21.s_c1_c4_c5
#print axioms Jiaozhen.Ch3.L21.s_c1_c5
#print axioms Jiaozhen.Ch3.L21.s_c2
#print axioms Jiaozhen.Ch3.L21.s_c2_c4
#print axioms Jiaozhen.Ch3.L21.s_c2_c4_c5
#print axioms Jiaozhen.Ch3.L21.s_c2_c5
#print axioms Jiaozhen.Ch3.L21.s_c4
#print axioms Jiaozhen.Ch3.L21.s_c4_c5
#print axioms Jiaozhen.Ch3.L21.s_c5
#print axioms Jiaozhen.Ch3.L22.h1_known
#print axioms Jiaozhen.Ch3.L22.h2_known
#print axioms Jiaozhen.Ch3.L22.h3_known
#print axioms Jiaozhen.Ch3.L22.h4_unsure
#print axioms Jiaozhen.Ch3.L22.h5_unsure
#print axioms Jiaozhen.Ch3.L22.h6_unsure
#print axioms Jiaozhen.Ch3.L22.claim_known
#print axioms Jiaozhen.Ch3.L22.s_h1
#print axioms Jiaozhen.Ch3.L22.s_h1_h2
#print axioms Jiaozhen.Ch3.L22.s_h1_h2_h3
#print axioms Jiaozhen.Ch3.L22.s_h1_h3
#print axioms Jiaozhen.Ch3.L22.s_h2
#print axioms Jiaozhen.Ch3.L22.s_h2_h3
#print axioms Jiaozhen.Ch3.L22.s_h3
#print axioms Jiaozhen.Ch3.L23.t1_known
#print axioms Jiaozhen.Ch3.L23.t2_known
#print axioms Jiaozhen.Ch3.L23.t3_known
#print axioms Jiaozhen.Ch3.L23.t4_example
#print axioms Jiaozhen.Ch3.L23.t4_false
#print axioms Jiaozhen.Ch3.L23.t5_unsure
#print axioms Jiaozhen.Ch3.L23.t6_unsure
#print axioms Jiaozhen.Ch3.L23.claim_known
#print axioms Jiaozhen.Ch3.L23.s_t1
#print axioms Jiaozhen.Ch3.L23.s_t1_t2
#print axioms Jiaozhen.Ch3.L23.s_t1_t2_t3
#print axioms Jiaozhen.Ch3.L23.s_t1_t3
#print axioms Jiaozhen.Ch3.L23.s_t2
#print axioms Jiaozhen.Ch3.L23.s_t2_t3
#print axioms Jiaozhen.Ch3.L23.s_t3
#print axioms Jiaozhen.Ch3.L24.k1_known
#print axioms Jiaozhen.Ch3.L24.k2_known
#print axioms Jiaozhen.Ch3.L24.k3_known
#print axioms Jiaozhen.Ch3.L24.k4_example
#print axioms Jiaozhen.Ch3.L24.k4_false
#print axioms Jiaozhen.Ch3.L24.k5_unsure
#print axioms Jiaozhen.Ch3.L24.k6_unsure
#print axioms Jiaozhen.Ch3.L24.claim_known
#print axioms Jiaozhen.Ch3.L24.s_k1
#print axioms Jiaozhen.Ch3.L24.s_k1_k2
#print axioms Jiaozhen.Ch3.L24.s_k1_k2_k3
#print axioms Jiaozhen.Ch3.L24.s_k1_k3
#print axioms Jiaozhen.Ch3.L24.s_k2
#print axioms Jiaozhen.Ch3.L24.s_k2_k3
#print axioms Jiaozhen.Ch3.L24.s_k3
#print axioms Jiaozhen.Ch3.L25.s1_known
#print axioms Jiaozhen.Ch3.L25.s2_known
#print axioms Jiaozhen.Ch3.L25.s3_known
#print axioms Jiaozhen.Ch3.L25.s4_known
#print axioms Jiaozhen.Ch3.L25.s5_unsure
#print axioms Jiaozhen.Ch3.L25.s6_unsure
#print axioms Jiaozhen.Ch3.L25.claim_known
#print axioms Jiaozhen.Ch3.L25.s_s1
#print axioms Jiaozhen.Ch3.L25.s_s1_s2
#print axioms Jiaozhen.Ch3.L25.s_s1_s2_s3
#print axioms Jiaozhen.Ch3.L25.s_s1_s2_s4
#print axioms Jiaozhen.Ch3.L25.s_s1_s3
#print axioms Jiaozhen.Ch3.L25.s_s1_s3_s4
#print axioms Jiaozhen.Ch3.L25.s_s1_s4
#print axioms Jiaozhen.Ch3.L25.s_s2
#print axioms Jiaozhen.Ch3.L25.s_s2_s3
#print axioms Jiaozhen.Ch3.L25.s_s2_s3_s4
#print axioms Jiaozhen.Ch3.L25.s_s2_s4
#print axioms Jiaozhen.Ch3.L25.s_s3
#print axioms Jiaozhen.Ch3.L25.s_s3_s4
#print axioms Jiaozhen.Ch3.L25.s_s4
