/-
  《较真》AI 关 D21（第 3 关 游泳课）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D21

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人会不会游泳、在深水区还是浅水区 -/
structure W where
  swim0 : Bool
  swim1 : Bool
  swim2 : Bool
  deep0 : Bool
  deep1 : Bool
  deep2 : Bool

def W.swim (w : W) : Person → Bool
  | .xiaolin => w.swim0
  | .xiaozhou => w.swim1
  | .xiaowu => w.swim2
/-- p 会游泳 -/
abbrev Swim (w : W) (p : Person) : Prop := w.swim p = true

def W.deep (w : W) : Person → Bool
  | .xiaolin => w.deep0
  | .xiaozhou => w.deep1
  | .xiaowu => w.deep2
/-- p 在深水区 -/
abbrev Deep (w : W) (p : Person) : Prop := w.deep p = true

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
/-- 会游泳的人都去了深水区 -/
abbrev F1 (w : W) : Prop := ∀ p : Person, Swim w p → Deep w p
/-- 不会游泳的人都留在浅水区 -/
abbrev F2 (w : W) : Prop := ∀ p : Person, ¬ Swim w p → ¬ Deep w p
/-- 有人会游泳 -/
abbrev F3 (w : W) : Prop := ∃ p : Person, Swim w p
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：小周会游泳 -/
abbrev C1 (w : W) : Prop := Swim w .xiaozhou
/-- 较真说：只有一个人会游泳 -/
abbrev C2 (w : W) : Prop := ∃ p : Person, Swim w p ∧ ∀ q : Person, Swim w q → q = p
/-- 较真说：有人在深水区 -/
abbrev C3 (w : W) : Prop := ∃ p : Person, Deep w p
/-- 较真说：小吴在浅水区的话就不会游 -/
abbrev C4 (w : W) : Prop := ¬ Deep w .xiaowu → ¬ Swim w .xiaowu

def w9 : W := ⟨false, false, true, false, false, true⟩
def w27 : W := ⟨false, true, true, false, true, true⟩
def w36 : W := ⟨true, false, false, true, false, false⟩
def w45 : W := ⟨true, false, true, true, false, true⟩
def w54 : W := ⟨true, true, false, true, true, false⟩
def w63 : W := ⟨true, true, true, true, true, true⟩
theorem c1_w9 : Known w9 ∧ ¬ C1 w9 := by decide
theorem c1_w36 : Known w36 ∧ ¬ C1 w36 := by decide
theorem c1_w45 : Known w45 ∧ ¬ C1 w45 := by decide
theorem c2_w27 : Known w27 ∧ ¬ C2 w27 := by decide
theorem c2_w45 : Known w45 ∧ ¬ C2 w45 := by decide
theorem c2_w54 : Known w54 ∧ ¬ C2 w54 := by decide
theorem c2_w63 : Known w63 ∧ ¬ C2 w63 := by decide
theorem c3_ok : ∀ w : W, Known w → C3 w := by decide
theorem c4_ok : ∀ w : W, Known w → C4 w := by decide
end Jiaozhen.AI.D21
