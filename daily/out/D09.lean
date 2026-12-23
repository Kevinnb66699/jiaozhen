/-
  《较真》AI 关 D09（第 9 关 超市送米）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D09

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人买没买满 100 元、拿没拿到米 -/
structure W where
  full0 : Bool
  full1 : Bool
  full2 : Bool
  rice0 : Bool
  rice1 : Bool
  rice2 : Bool

def W.full (w : W) : Person → Bool
  | .xiaolin => w.full0
  | .xiaozhou => w.full1
  | .xiaowu => w.full2
/-- p 买满了 100 元 -/
abbrev Full (w : W) (p : Person) : Prop := w.full p = true

def W.rice (w : W) : Person → Bool
  | .xiaolin => w.rice0
  | .xiaozhou => w.rice1
  | .xiaowu => w.rice2
/-- p 拿到了一袋米 -/
abbrev Rice (w : W) (p : Person) : Prop := w.rice p = true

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
/-- 买满 100 元的顾客都送了一袋米 -/
abbrev F1 (w : W) : Prop := ∀ p : Person, Full w p → Rice w p
/-- 至少有两个人买满了 100 元 -/
abbrev F2 (w : W) : Prop := (Full w .xiaolin ∧ Full w .xiaozhou) ∨ (Full w .xiaolin ∧ Full w .xiaowu) ∨ (Full w .xiaozhou ∧ Full w .xiaowu)
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：至少两个人拿到了米 -/
abbrev C1 (w : W) : Prop := (Rice w .xiaolin ∧ Rice w .xiaozhou) ∨ (Rice w .xiaolin ∧ Rice w .xiaowu) ∨ (Rice w .xiaozhou ∧ Rice w .xiaowu)
/-- 较真说：小林买满了 100 元 -/
abbrev C2 (w : W) : Prop := Full w .xiaolin
/-- 较真说：拿到米的人都买满了 -/
abbrev C3 (w : W) : Prop := ∀ p : Person, Rice w p → Full w p
/-- 较真说：小周没拿到米的话，他就没买满 -/
abbrev C4 (w : W) : Prop := ¬ Rice w .xiaozhou → ¬ Full w .xiaozhou

def w27 : W := ⟨false, true, true, false, true, true⟩
def w31 : W := ⟨false, true, true, true, true, true⟩
def w47 : W := ⟨true, false, true, true, true, true⟩
def w55 : W := ⟨true, true, false, true, true, true⟩
theorem c1_ok : ∀ w : W, Known w → C1 w := by decide
theorem c2_w27 : Known w27 ∧ ¬ C2 w27 := by decide
theorem c2_w31 : Known w31 ∧ ¬ C2 w31 := by decide
theorem c3_w31 : Known w31 ∧ ¬ C3 w31 := by decide
theorem c3_w47 : Known w47 ∧ ¬ C3 w47 := by decide
theorem c3_w55 : Known w55 ∧ ¬ C3 w55 := by decide
theorem c4_ok : ∀ w : W, Known w → C4 w := by decide
end Jiaozhen.AI.D09
