/-
  《较真》AI 关 D02（第 2 关 图书馆）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D02

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人的书超没超期、这个月借没借到新书 -/
structure W where
  overdue0 : Bool
  overdue1 : Bool
  overdue2 : Bool
  borrow0 : Bool
  borrow1 : Bool
  borrow2 : Bool

def W.overdue (w : W) : Person → Bool
  | .xiaolin => w.overdue0
  | .xiaozhou => w.overdue1
  | .xiaowu => w.overdue2
/-- p 的书超期没还 -/
abbrev Overdue (w : W) (p : Person) : Prop := w.overdue p = true

def W.borrow (w : W) : Person → Bool
  | .xiaolin => w.borrow0
  | .xiaozhou => w.borrow1
  | .xiaowu => w.borrow2
/-- p 这个月借到了新书 -/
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
/-- 书超期没还的人，这个月都借不了新书 -/
abbrev F1 (w : W) : Prop := ∀ p : Person, Overdue w p → ¬ Borrow w p
/-- 有人这个月借到了新书 -/
abbrev F2 (w : W) : Prop := ∃ p : Person, Borrow w p
/-- 小周的书超期了 -/
abbrev F3 (w : W) : Prop := Overdue w .xiaozhou
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：小林借到了新书 -/
abbrev C1 (w : W) : Prop := Borrow w .xiaolin
/-- 较真说：小吴没借到新书的话，他的书就超期了 -/
abbrev C2 (w : W) : Prop := ¬ Borrow w .xiaowu → Overdue w .xiaowu
/-- 较真说：书没超期的人都借到了新书 -/
abbrev C3 (w : W) : Prop := ∀ p : Person, ¬ Overdue w p → Borrow w p
/-- 较真说：小林和小吴里至少一个借到了新书 -/
abbrev C4 (w : W) : Prop := Borrow w .xiaolin ∨ Borrow w .xiaowu

def w17 : W := ⟨false, true, false, false, false, true⟩
def w20 : W := ⟨false, true, false, true, false, false⟩
def w49 : W := ⟨true, true, false, false, false, true⟩
theorem c1_w17 : Known w17 ∧ ¬ C1 w17 := by decide
theorem c1_w49 : Known w49 ∧ ¬ C1 w49 := by decide
theorem c2_w20 : Known w20 ∧ ¬ C2 w20 := by decide
theorem c3_w17 : Known w17 ∧ ¬ C3 w17 := by decide
theorem c3_w20 : Known w20 ∧ ¬ C3 w20 := by decide
theorem c4_ok : ∀ w : W, Known w → C4 w := by decide
end Jiaozhen.AI.D02
