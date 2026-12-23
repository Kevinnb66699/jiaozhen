/-
  《较真》AI 关 D41（第 23 关 接力赛）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D41

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人报没报接力赛、放学去没去练习 -/
structure W where
  relay0 : Bool
  relay1 : Bool
  relay2 : Bool
  practice0 : Bool
  practice1 : Bool
  practice2 : Bool

def W.relay (w : W) : Person → Bool
  | .xiaolin => w.relay0
  | .xiaozhou => w.relay1
  | .xiaowu => w.relay2
/-- p 报了接力赛 -/
abbrev Relay (w : W) (p : Person) : Prop := w.relay p = true

def W.practice (w : W) : Person → Bool
  | .xiaolin => w.practice0
  | .xiaozhou => w.practice1
  | .xiaowu => w.practice2
/-- p 放学去操场练习 -/
abbrev Practice (w : W) (p : Person) : Prop := w.practice p = true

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
/-- 报了接力赛的人，放学都去练习 -/
abbrev F1 (w : W) : Prop := ∀ p : Person, Relay w p → Practice w p
/-- 有人报了接力赛 -/
abbrev F2 (w : W) : Prop := ∃ p : Person, Relay w p
/-- 小林放学去练习了 -/
abbrev F3 (w : W) : Prop := Practice w .xiaolin
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：有人报了接力也去练了 -/
abbrev C1 (w : W) : Prop := ∃ p : Person, Relay w p ∧ Practice w p
/-- 较真说：小林报了接力赛 -/
abbrev C2 (w : W) : Prop := Relay w .xiaolin
/-- 较真说：至少两个人去练习 -/
abbrev C3 (w : W) : Prop := ∃ p : Person, ∃ q : Person, p ≠ q ∧ Practice w p ∧ Practice w q
/-- 较真说：有人没报接力赛 -/
abbrev C4 (w : W) : Prop := ∃ p : Person, ¬ Relay w p

def w13 : W := ⟨false, false, true, true, false, true⟩
def w15 : W := ⟨false, false, true, true, true, true⟩
def w22 : W := ⟨false, true, false, true, true, false⟩
def w23 : W := ⟨false, true, false, true, true, true⟩
def w31 : W := ⟨false, true, true, true, true, true⟩
def w36 : W := ⟨true, false, false, true, false, false⟩
def w63 : W := ⟨true, true, true, true, true, true⟩
theorem c1_ok : ∀ w : W, Known w → C1 w := by decide
theorem c2_w13 : Known w13 ∧ ¬ C2 w13 := by decide
theorem c2_w15 : Known w15 ∧ ¬ C2 w15 := by decide
theorem c2_w22 : Known w22 ∧ ¬ C2 w22 := by decide
theorem c2_w23 : Known w23 ∧ ¬ C2 w23 := by decide
theorem c2_w31 : Known w31 ∧ ¬ C2 w31 := by decide
theorem c3_w36 : Known w36 ∧ ¬ C3 w36 := by decide
theorem c4_w63 : Known w63 ∧ ¬ C4 w63 := by decide
end Jiaozhen.AI.D41
