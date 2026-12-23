/-
  《较真》AI 关 D30（第 12 关 奶茶店庆）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D30

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人是不是会员、买奶茶打没打八折 -/
structure W where
  member0 : Bool
  member1 : Bool
  member2 : Bool
  discount0 : Bool
  discount1 : Bool
  discount2 : Bool

def W.member (w : W) : Person → Bool
  | .xiaolin => w.member0
  | .xiaozhou => w.member1
  | .xiaowu => w.member2
/-- p 是奶茶店会员 -/
abbrev Member (w : W) (p : Person) : Prop := w.member p = true

def W.discount (w : W) : Person → Bool
  | .xiaolin => w.discount0
  | .xiaozhou => w.discount1
  | .xiaowu => w.discount2
/-- p 买奶茶打了八折 -/
abbrev Discount (w : W) (p : Person) : Prop := w.discount p = true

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
/-- 会员买奶茶都打八折 -/
abbrev F1 (w : W) : Prop := ∀ p : Person, Member w p → Discount w p
/-- 不是会员的，今天也打八折 -/
abbrev F2 (w : W) : Prop := ∀ p : Person, ¬ Member w p → Discount w p
/-- 至少两个人是会员 -/
abbrev F3 (w : W) : Prop := ∃ p : Person, ∃ q : Person, p ≠ q ∧ Member w p ∧ Member w q
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：三个人都打了八折 -/
abbrev C1 (w : W) : Prop := ∀ p : Person, Discount w p
/-- 较真说：小林是会员 -/
abbrev C2 (w : W) : Prop := Member w .xiaolin
/-- 较真说：有人不是会员 -/
abbrev C3 (w : W) : Prop := ∃ p : Person, ¬ Member w p
/-- 较真说：打八折的都是会员 -/
abbrev C4 (w : W) : Prop := ∀ p : Person, Discount w p → Member w p

def w31 : W := ⟨false, true, true, true, true, true⟩
def w47 : W := ⟨true, false, true, true, true, true⟩
def w55 : W := ⟨true, true, false, true, true, true⟩
def w63 : W := ⟨true, true, true, true, true, true⟩
theorem c1_ok : ∀ w : W, Known w → C1 w := by decide
theorem c2_w31 : Known w31 ∧ ¬ C2 w31 := by decide
theorem c3_w63 : Known w63 ∧ ¬ C3 w63 := by decide
theorem c4_w31 : Known w31 ∧ ¬ C4 w31 := by decide
theorem c4_w47 : Known w47 ∧ ¬ C4 w47 := by decide
theorem c4_w55 : Known w55 ∧ ¬ C4 w55 := by decide
end Jiaozhen.AI.D30
