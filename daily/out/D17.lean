/-
  《较真》AI 关 D17（第 17 关 没收手机）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D17

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人的手机在课上响没响、被没被没收 -/
structure W where
  ring0 : Bool
  ring1 : Bool
  ring2 : Bool
  taken0 : Bool
  taken1 : Bool
  taken2 : Bool

def W.ring (w : W) : Person → Bool
  | .xiaolin => w.ring0
  | .xiaozhou => w.ring1
  | .xiaowu => w.ring2
/-- p 的手机在课上响了 -/
abbrev Ring (w : W) (p : Person) : Prop := w.ring p = true

def W.taken (w : W) : Person → Bool
  | .xiaolin => w.taken0
  | .xiaozhou => w.taken1
  | .xiaowu => w.taken2
/-- p 的手机被没收了 -/
abbrev Taken (w : W) (p : Person) : Prop := w.taken p = true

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
/-- 手机在课上响了的人，手机都被没收了 -/
abbrev F1 (w : W) : Prop := ∀ p : Person, Ring w p → Taken w p
/-- 小林的手机没被没收 -/
abbrev F2 (w : W) : Prop := ¬ Taken w .xiaolin
/-- 有人的手机被没收了 -/
abbrev F3 (w : W) : Prop := ∃ p : Person, Taken w p
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：有人的手机在课上响了 -/
abbrev C1 (w : W) : Prop := ∃ p : Person, Ring w p
/-- 较真说：小林的手机没响过 -/
abbrev C2 (w : W) : Prop := ¬ Ring w .xiaolin
/-- 较真说：小周手机响了的话，就被没收了 -/
abbrev C3 (w : W) : Prop := Ring w .xiaozhou → Taken w .xiaozhou
/-- 较真说：小吴手机没响的话，就没被没收 -/
abbrev C4 (w : W) : Prop := ¬ Ring w .xiaowu → ¬ Taken w .xiaowu

def w1 : W := ⟨false, false, false, false, false, true⟩
def w2 : W := ⟨false, false, false, false, true, false⟩
def w3 : W := ⟨false, false, false, false, true, true⟩
def w19 : W := ⟨false, true, false, false, true, true⟩
theorem c1_w1 : Known w1 ∧ ¬ C1 w1 := by decide
theorem c1_w2 : Known w2 ∧ ¬ C1 w2 := by decide
theorem c1_w3 : Known w3 ∧ ¬ C1 w3 := by decide
theorem c2_ok : ∀ w : W, Known w → C2 w := by decide
theorem c3_ok : ∀ w : W, Known w → C3 w := by decide
theorem c4_w1 : Known w1 ∧ ¬ C4 w1 := by decide
theorem c4_w3 : Known w3 ∧ ¬ C4 w3 := by decide
theorem c4_w19 : Known w19 ∧ ¬ C4 w19 := by decide
end Jiaozhen.AI.D17
