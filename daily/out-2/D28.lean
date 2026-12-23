/-
  《较真》AI 关 D28（第 10 关 音乐会）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D28

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人买没买票、进没进场 -/
structure W where
  ticket0 : Bool
  ticket1 : Bool
  ticket2 : Bool
  inside0 : Bool
  inside1 : Bool
  inside2 : Bool

def W.ticket (w : W) : Person → Bool
  | .xiaolin => w.ticket0
  | .xiaozhou => w.ticket1
  | .xiaowu => w.ticket2
/-- p 买了票 -/
abbrev Ticket (w : W) (p : Person) : Prop := w.ticket p = true

def W.inside (w : W) : Person → Bool
  | .xiaolin => w.inside0
  | .xiaozhou => w.inside1
  | .xiaowu => w.inside2
/-- p 进场了 -/
abbrev Inside (w : W) (p : Person) : Prop := w.inside p = true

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
/-- 买了票的人都进场了 -/
abbrev F1 (w : W) : Prop := ∀ p : Person, Ticket w p → Inside w p
/-- 有人买了票 -/
abbrev F2 (w : W) : Prop := ∃ p : Person, Ticket w p
/-- 正好一个人没进场 -/
abbrev F3 (w : W) : Prop := ∃ p : Person, ¬ Inside w p ∧ ∀ q : Person, ¬ Inside w q → q = p
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：有人没买票 -/
abbrev C1 (w : W) : Prop := ∃ p : Person, ¬ Ticket w p
/-- 较真说：进场的人都买了票 -/
abbrev C2 (w : W) : Prop := ∀ p : Person, Inside w p → Ticket w p
/-- 较真说：有人没买票也进了场 -/
abbrev C3 (w : W) : Prop := ∃ p : Person, ¬ Ticket w p ∧ Inside w p
/-- 较真说：有人买了票也进了场 -/
abbrev C4 (w : W) : Prop := ∃ p : Person, Ticket w p ∧ Inside w p

def w11 : W := ⟨false, false, true, false, true, true⟩
def w13 : W := ⟨false, false, true, true, false, true⟩
def w19 : W := ⟨false, true, false, false, true, true⟩
def w22 : W := ⟨false, true, false, true, true, false⟩
def w27 : W := ⟨false, true, true, false, true, true⟩
def w37 : W := ⟨true, false, false, true, false, true⟩
def w38 : W := ⟨true, false, false, true, true, false⟩
def w45 : W := ⟨true, false, true, true, false, true⟩
def w54 : W := ⟨true, true, false, true, true, false⟩
theorem c1_ok : ∀ w : W, Known w → C1 w := by decide
theorem c2_w11 : Known w11 ∧ ¬ C2 w11 := by decide
theorem c2_w13 : Known w13 ∧ ¬ C2 w13 := by decide
theorem c2_w19 : Known w19 ∧ ¬ C2 w19 := by decide
theorem c2_w22 : Known w22 ∧ ¬ C2 w22 := by decide
theorem c2_w37 : Known w37 ∧ ¬ C2 w37 := by decide
theorem c2_w38 : Known w38 ∧ ¬ C2 w38 := by decide
theorem c3_w27 : Known w27 ∧ ¬ C3 w27 := by decide
theorem c3_w45 : Known w45 ∧ ¬ C3 w45 := by decide
theorem c3_w54 : Known w54 ∧ ¬ C3 w54 := by decide
theorem c4_ok : ∀ w : W, Known w → C4 w := by decide
end Jiaozhen.AI.D28
