/-
  《较真》AI 关 D03（第 3 关 充电宝）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D03

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人手机电量低不低、借没借充电宝 -/
structure W where
  low0 : Bool
  low1 : Bool
  low2 : Bool
  borrow0 : Bool
  borrow1 : Bool
  borrow2 : Bool

def W.low (w : W) : Person → Bool
  | .xiaolin => w.low0
  | .xiaozhou => w.low1
  | .xiaowu => w.low2
/-- p 的手机电量不到 20% -/
abbrev Low (w : W) (p : Person) : Prop := w.low p = true

def W.borrow (w : W) : Person → Bool
  | .xiaolin => w.borrow0
  | .xiaozhou => w.borrow1
  | .xiaowu => w.borrow2
/-- p 借了充电宝 -/
abbrev Borrow (w : W) (p : Person) : Prop := w.borrow p = true

instance (q : Person → Prop) [DecidablePred q] : Decidable (∀ p, q p) :=
  decidable_of_iff (q .xiaolin ∧ q .xiaozhou ∧ q .xiaowu)
    ⟨fun ⟨h0, h1, h2⟩ p => by cases p <;> assumption, fun h => ⟨h _, h _, h _⟩⟩

instance (q : Person → Prop) [DecidablePred q] : Decidable (∃ p, q p) :=
  decidable_of_iff (q .xiaolin ∨ q .xiaozhou ∨ q .xiaowu)
    ⟨fun h => by rcases h with h | h | h <;> exact ⟨_, h⟩,
     fun ⟨p, h⟩ => by cases p <;> simp_all⟩

/-- 情况一共 64 种：对每一种都成立，就是对所有情况都成立 -/
instance (q : W → Prop) [DecidablePred q] : Decidable (∀ w, q w) :=
  decidable_of_iff (∀ a0 a1 a2 a3 a4 a5 : Bool, q ⟨a0, a1, a2, a3, a4, a5⟩)
    ⟨fun h w => by cases w; exact h _ _ _ _ _ _, fun h _ _ _ _ _ _ => h _⟩

/-- 全部 64 种情况，第一个开关变得最慢（和 src/levels-ai.mjs 的 worldBits 一样） -/
def allW : List W :=
  let bs := [false, true]
  bs.flatMap fun a0 =>
  bs.flatMap fun a1 =>
  bs.flatMap fun a2 =>
  bs.flatMap fun a3 =>
  bs.flatMap fun a4 =>
  bs.flatMap fun a5 =>
  [⟨a0, a1, a2, a3, a4, a5⟩]

/-- 一句话在每种情况下成不成立，写成一串 0 和 1 -/
def table (f : W → Bool) : String := allW.foldl (fun s w => s ++ (if f w then "1" else "0")) ""

-- 场景说的事
/-- 只有电量不到 20% 的人才能借充电宝 -/
abbrev F1 (w : W) : Prop := ∀ p : Person, Borrow w p → Low w p
/-- 小周借了充电宝 -/
abbrev F2 (w : W) : Prop := Borrow w .xiaozhou
/-- 借了充电宝的只有小周 -/
abbrev F3 (w : W) : Prop := ∀ p : Person, Borrow w p → p = .xiaozhou
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：小周的手机电量不到 20% -/
abbrev C1 (w : W) : Prop := Low w .xiaozhou
/-- 较真说：小林的手机电量还够 -/
abbrev C2 (w : W) : Prop := ¬ Low w .xiaolin
/-- 较真说：电量低的人都借了充电宝 -/
abbrev C3 (w : W) : Prop := ∀ p : Person, Low w p → Borrow w p
/-- 较真说：小吴电量够的话，他就没借充电宝 -/
abbrev C4 (w : W) : Prop := ¬ Low w .xiaowu → ¬ Borrow w .xiaowu

def w26 : W := ⟨false, true, true, false, true, false⟩
def w50 : W := ⟨true, true, false, false, true, false⟩
def w58 : W := ⟨true, true, true, false, true, false⟩
theorem c1_ok : ∀ w : W, Known w → C1 w := by decide
theorem c2_w50 : Known w50 ∧ ¬ C2 w50 := by decide
theorem c2_w58 : Known w58 ∧ ¬ C2 w58 := by decide
theorem c3_w26 : Known w26 ∧ ¬ C3 w26 := by decide
theorem c3_w50 : Known w50 ∧ ¬ C3 w50 := by decide
theorem c3_w58 : Known w58 ∧ ¬ C3 w58 := by decide
theorem c4_ok : ∀ w : W, Known w → C4 w := by decide
end Jiaozhen.AI.D03
