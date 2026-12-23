/-
  《较真》AI 关 D23（第 5 关 拍合影）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D23

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人戴没戴帽子、戴没戴红领巾 -/
structure W where
  hat0 : Bool
  hat1 : Bool
  hat2 : Bool
  scarf0 : Bool
  scarf1 : Bool
  scarf2 : Bool

def W.hat (w : W) : Person → Bool
  | .xiaolin => w.hat0
  | .xiaozhou => w.hat1
  | .xiaowu => w.hat2
/-- p 戴了帽子 -/
abbrev Hat (w : W) (p : Person) : Prop := w.hat p = true

def W.scarf (w : W) : Person → Bool
  | .xiaolin => w.scarf0
  | .xiaozhou => w.scarf1
  | .xiaowu => w.scarf2
/-- p 戴了红领巾 -/
abbrev Scarf (w : W) (p : Person) : Prop := w.scarf p = true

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
/-- 小林戴了红领巾 -/
abbrev F1 (w : W) : Prop := Scarf w .xiaolin
/-- 小周戴了红领巾 -/
abbrev F2 (w : W) : Prop := Scarf w .xiaozhou
/-- 有人戴了帽子 -/
abbrev F3 (w : W) : Prop := ∃ p : Person, Hat w p
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：有人帽子红领巾都戴了 -/
abbrev C1 (w : W) : Prop := ∃ p : Person, Hat w p ∧ Scarf w p
/-- 较真说：有人没戴帽子 -/
abbrev C2 (w : W) : Prop := ∃ p : Person, ¬ Hat w p
/-- 较真说：至少两个人戴了红领巾 -/
abbrev C3 (w : W) : Prop := ∃ p : Person, ∃ q : Person, p ≠ q ∧ Scarf w p ∧ Scarf w q
/-- 较真说：小吴没戴红领巾 -/
abbrev C4 (w : W) : Prop := ¬ Scarf w .xiaowu

def w14 : W := ⟨false, false, true, true, true, false⟩
def w15 : W := ⟨false, false, true, true, true, true⟩
def w23 : W := ⟨false, true, false, true, true, true⟩
def w31 : W := ⟨false, true, true, true, true, true⟩
def w39 : W := ⟨true, false, false, true, true, true⟩
def w47 : W := ⟨true, false, true, true, true, true⟩
def w55 : W := ⟨true, true, false, true, true, true⟩
def w62 : W := ⟨true, true, true, true, true, false⟩
def w63 : W := ⟨true, true, true, true, true, true⟩
theorem c1_w14 : Known w14 ∧ ¬ C1 w14 := by decide
theorem c2_w62 : Known w62 ∧ ¬ C2 w62 := by decide
theorem c2_w63 : Known w63 ∧ ¬ C2 w63 := by decide
theorem c3_ok : ∀ w : W, Known w → C3 w := by decide
theorem c4_w15 : Known w15 ∧ ¬ C4 w15 := by decide
theorem c4_w23 : Known w23 ∧ ¬ C4 w23 := by decide
theorem c4_w31 : Known w31 ∧ ¬ C4 w31 := by decide
theorem c4_w39 : Known w39 ∧ ¬ C4 w39 := by decide
theorem c4_w47 : Known w47 ∧ ¬ C4 w47 := by decide
theorem c4_w55 : Known w55 ∧ ¬ C4 w55 := by decide
theorem c4_w63 : Known w63 ∧ ¬ C4 w63 := by decide
end Jiaozhen.AI.D23
