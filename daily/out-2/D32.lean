/-
  《较真》AI 关 D32（第 14 关 跑步比赛）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D32

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人报没报名、有没有号码布 -/
structure W where
  signup0 : Bool
  signup1 : Bool
  signup2 : Bool
  bib0 : Bool
  bib1 : Bool
  bib2 : Bool

def W.signup (w : W) : Person → Bool
  | .xiaolin => w.signup0
  | .xiaozhou => w.signup1
  | .xiaowu => w.signup2
/-- p 报名了跑步比赛 -/
abbrev Signup (w : W) (p : Person) : Prop := w.signup p = true

def W.bib (w : W) : Person → Bool
  | .xiaolin => w.bib0
  | .xiaozhou => w.bib1
  | .xiaowu => w.bib2
/-- p 领到了号码布 -/
abbrev Bib (w : W) (p : Person) : Prop := w.bib p = true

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
/-- 报了名的人都领到了号码布 -/
abbrev F1 (w : W) : Prop := ∀ p : Person, Signup w p → Bib w p
/-- 小林报了名 -/
abbrev F2 (w : W) : Prop := Signup w .xiaolin
/-- 小周要是领了号码布，就一定报了名 -/
abbrev F3 (w : W) : Prop := Bib w .xiaozhou → Signup w .xiaozhou
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：小林有号码布 -/
abbrev C1 (w : W) : Prop := Bib w .xiaolin
/-- 较真说：有号码布的都报了名 -/
abbrev C2 (w : W) : Prop := ∀ p : Person, Bib w p → Signup w p
/-- 较真说：小吴没报名 -/
abbrev C3 (w : W) : Prop := ¬ Signup w .xiaowu
/-- 较真说：小周报名就是有号码布 -/
abbrev C4 (w : W) : Prop := Signup w .xiaozhou ↔ Bib w .xiaozhou

def w37 : W := ⟨true, false, false, true, false, true⟩
def w45 : W := ⟨true, false, true, true, false, true⟩
def w55 : W := ⟨true, true, false, true, true, true⟩
def w63 : W := ⟨true, true, true, true, true, true⟩
theorem c1_ok : ∀ w : W, Known w → C1 w := by decide
theorem c2_w37 : Known w37 ∧ ¬ C2 w37 := by decide
theorem c2_w55 : Known w55 ∧ ¬ C2 w55 := by decide
theorem c3_w45 : Known w45 ∧ ¬ C3 w45 := by decide
theorem c3_w63 : Known w63 ∧ ¬ C3 w63 := by decide
theorem c4_ok : ∀ w : W, Known w → C4 w := by decide
end Jiaozhen.AI.D32
