/-
  《较真》AI 关 D12（第 12 关 狗狗乐园）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D12

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每家的狗打没打疫苗、进没进乐园 -/
structure W where
  vac0 : Bool
  vac1 : Bool
  vac2 : Bool
  park0 : Bool
  park1 : Bool
  park2 : Bool

def W.vac (w : W) : Person → Bool
  | .xiaolin => w.vac0
  | .xiaozhou => w.vac1
  | .xiaowu => w.vac2
/-- p 家的狗打过疫苗 -/
abbrev Vaccinated (w : W) (p : Person) : Prop := w.vac p = true

def W.park (w : W) : Person → Bool
  | .xiaolin => w.park0
  | .xiaozhou => w.park1
  | .xiaowu => w.park2
/-- p 家的狗进了乐园 -/
abbrev InPark (w : W) (p : Person) : Prop := w.park p = true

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
/-- 只有打过疫苗的狗才能进乐园 -/
abbrev F1 (w : W) : Prop := ∀ p : Person, InPark w p → Vaccinated w p
/-- 今天有狗进了乐园 -/
abbrev F2 (w : W) : Prop := ∃ p : Person, InPark w p
/-- 小周家的狗没打疫苗 -/
abbrev F3 (w : W) : Prop := ¬ Vaccinated w .xiaozhou
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：小周家的狗没进乐园 -/
abbrev C1 (w : W) : Prop := ¬ InPark w .xiaozhou
/-- 较真说：小林家的狗进了乐园 -/
abbrev C2 (w : W) : Prop := InPark w .xiaolin
/-- 较真说：打过疫苗的狗都进了乐园 -/
abbrev C3 (w : W) : Prop := ∀ p : Person, Vaccinated w p → InPark w p
/-- 较真说：小林和小吴家至少一只狗打过疫苗 -/
abbrev C4 (w : W) : Prop := Vaccinated w .xiaolin ∨ Vaccinated w .xiaowu

def w9 : W := ⟨false, false, true, false, false, true⟩
def w41 : W := ⟨true, false, true, false, false, true⟩
def w44 : W := ⟨true, false, true, true, false, false⟩
theorem c1_ok : ∀ w : W, Known w → C1 w := by decide
theorem c2_w9 : Known w9 ∧ ¬ C2 w9 := by decide
theorem c2_w41 : Known w41 ∧ ¬ C2 w41 := by decide
theorem c3_w41 : Known w41 ∧ ¬ C3 w41 := by decide
theorem c3_w44 : Known w44 ∧ ¬ C3 w44 := by decide
theorem c4_ok : ∀ w : W, Known w → C4 w := by decide
end Jiaozhen.AI.D12
