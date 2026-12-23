/-
  《较真》AI 关 D11（第 11 关 闹钟）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D11

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人定没定闹钟、迟没迟到 -/
structure W where
  alarm0 : Bool
  alarm1 : Bool
  alarm2 : Bool
  late0 : Bool
  late1 : Bool
  late2 : Bool

def W.alarm (w : W) : Person → Bool
  | .xiaolin => w.alarm0
  | .xiaozhou => w.alarm1
  | .xiaowu => w.alarm2
/-- p 定了闹钟 -/
abbrev Alarm (w : W) (p : Person) : Prop := w.alarm p = true

def W.late (w : W) : Person → Bool
  | .xiaolin => w.late0
  | .xiaozhou => w.late1
  | .xiaowu => w.late2
/-- p 迟到了 -/
abbrev Late (w : W) (p : Person) : Prop := w.late p = true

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
/-- 定了闹钟的人都没迟到 -/
abbrev F1 (w : W) : Prop := ∀ p : Person, Alarm w p → ¬ Late w p
/-- 小周迟到了 -/
abbrev F2 (w : W) : Prop := Late w .xiaozhou
/-- 小吴没定闹钟 -/
abbrev F3 (w : W) : Prop := ¬ Alarm w .xiaowu
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：小周没定闹钟 -/
abbrev C1 (w : W) : Prop := ¬ Alarm w .xiaozhou
/-- 较真说：小吴迟到了 -/
abbrev C2 (w : W) : Prop := Late w .xiaowu
/-- 较真说：没迟到的人都定了闹钟 -/
abbrev C3 (w : W) : Prop := ∀ p : Person, ¬ Late w p → Alarm w p
/-- 较真说：至少两个人没定闹钟 -/
abbrev C4 (w : W) : Prop := (¬ Alarm w .xiaolin ∧ ¬ Alarm w .xiaozhou) ∨ (¬ Alarm w .xiaolin ∧ ¬ Alarm w .xiaowu) ∨ (¬ Alarm w .xiaozhou ∧ ¬ Alarm w .xiaowu)

def w2 : W := ⟨false, false, false, false, true, false⟩
def w3 : W := ⟨false, false, false, false, true, true⟩
def w6 : W := ⟨false, false, false, true, true, false⟩
def w34 : W := ⟨true, false, false, false, true, false⟩
theorem c1_ok : ∀ w : W, Known w → C1 w := by decide
theorem c2_w2 : Known w2 ∧ ¬ C2 w2 := by decide
theorem c2_w6 : Known w6 ∧ ¬ C2 w6 := by decide
theorem c2_w34 : Known w34 ∧ ¬ C2 w34 := by decide
theorem c3_w2 : Known w2 ∧ ¬ C3 w2 := by decide
theorem c3_w3 : Known w3 ∧ ¬ C3 w3 := by decide
theorem c3_w6 : Known w6 ∧ ¬ C3 w6 := by decide
theorem c3_w34 : Known w34 ∧ ¬ C3 w34 := by decide
theorem c4_ok : ∀ w : W, Known w → C4 w := by decide
end Jiaozhen.AI.D11
