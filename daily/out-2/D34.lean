/-
  《较真》AI 关 D34（第 16 关 运动会）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D34

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人带没带水壶、戴没戴帽子 -/
structure W where
  bottle0 : Bool
  bottle1 : Bool
  bottle2 : Bool
  hat0 : Bool
  hat1 : Bool
  hat2 : Bool

def W.bottle (w : W) : Person → Bool
  | .xiaolin => w.bottle0
  | .xiaozhou => w.bottle1
  | .xiaowu => w.bottle2
/-- p 带了水壶 -/
abbrev Bottle (w : W) (p : Person) : Prop := w.bottle p = true

def W.hat (w : W) : Person → Bool
  | .xiaolin => w.hat0
  | .xiaozhou => w.hat1
  | .xiaowu => w.hat2
/-- p 戴了帽子 -/
abbrev Hat (w : W) (p : Person) : Prop := w.hat p = true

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
/-- 小林带了水壶 -/
abbrev F1 (w : W) : Prop := Bottle w .xiaolin
/-- 小周没带水壶，但戴了帽子 -/
abbrev F2 (w : W) : Prop := ¬ Bottle w .xiaozhou ∧ Hat w .xiaozhou
/-- 有人水壶和帽子都带了 -/
abbrev F3 (w : W) : Prop := ∃ p : Person, Bottle w p ∧ Hat w p
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：至少两个人戴了帽子 -/
abbrev C1 (w : W) : Prop := ∃ p : Person, ∃ q : Person, p ≠ q ∧ Hat w p ∧ Hat w q
/-- 较真说：小林戴了帽子 -/
abbrev C2 (w : W) : Prop := Hat w .xiaolin
/-- 较真说：带水壶的都戴了帽子 -/
abbrev C3 (w : W) : Prop := ∀ p : Person, Bottle w p → Hat w p
/-- 较真说：小吴带了水壶 -/
abbrev C4 (w : W) : Prop := Bottle w .xiaowu

def w38 : W := ⟨true, false, false, true, true, false⟩
def w39 : W := ⟨true, false, false, true, true, true⟩
def w43 : W := ⟨true, false, true, false, true, true⟩
def w46 : W := ⟨true, false, true, true, true, false⟩
theorem c1_ok : ∀ w : W, Known w → C1 w := by decide
theorem c2_w43 : Known w43 ∧ ¬ C2 w43 := by decide
theorem c3_w43 : Known w43 ∧ ¬ C3 w43 := by decide
theorem c3_w46 : Known w46 ∧ ¬ C3 w46 := by decide
theorem c4_w38 : Known w38 ∧ ¬ C4 w38 := by decide
theorem c4_w39 : Known w39 ∧ ¬ C4 w39 := by decide
end Jiaozhen.AI.D34
