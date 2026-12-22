/-
  《较真》试玩原型第 2 版的全部判定。由 build/gen.mjs 生成，请勿手改。
  每种情况用一个自然数 w 编码，每个事实占一位（位的含义见 src/levels.mjs 里各关的 atoms）。
  intent 是原话的意思，c0、c1…是玩家能拼出的每一句话，ai 是“挑错”关里较真说错的那句。
  只用 Lean 核心库，不需要 Mathlib。
-/
set_option maxRecDepth 1000000

def table (n : Nat) (p : Nat → Prop) [DecidablePred p] : String :=
  (List.range n).foldl (fun s w => s.push (if decide (p w) then '1' else '0')) ""

namespace L1
def Trash (w : Nat) (x : Fin 3) : Bool := w.testBit (0 + x.val)
-- 原话：宿舍里，没有谁没倒过垃圾。
-- ∀ x, Trash x
def intent (w : Nat) : Prop := ∀ x : Fin 3, Trash w x = true
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- 每个人都没倒过垃圾。
-- ∀ x, ¬Trash x
def c0 (w : Nat) : Prop := ∀ x : Fin 3, ¬ (Trash w x = true)
instance dec_c0 : DecidablePred c0 := fun w => by unfold c0; infer_instance
-- 每个人都倒过垃圾。
-- ∀ x, Trash x
def c1 (w : Nat) : Prop := ∀ x : Fin 3, Trash w x = true
instance dec_c1 : DecidablePred c1 := fun w => by unfold c1; infer_instance
-- 有人没倒过垃圾。
-- ∃ x, ¬Trash x
def c2 (w : Nat) : Prop := ∃ x : Fin 3, ¬ (Trash w x = true)
instance dec_c2 : DecidablePred c2 := fun w => by unfold c2; infer_instance
-- 有人倒过垃圾。
-- ∃ x, Trash x
def c3 (w : Nat) : Prop := ∃ x : Fin 3, Trash w x = true
instance dec_c3 : DecidablePred c3 := fun w => by unfold c3; infer_instance
end L1

namespace L2
def Opens (w : Nat) (x y : Fin 3) : Bool := w.testBit (0 + x.val * 3 + y.val)
-- 原话：所有的门，用同一把钥匙就能全部打开。
-- ∃ k, ∀ d, Opens k d
def intent (w : Nat) : Prop := ∃ k : Fin 3, ∀ d : Fin 3, Opens w k d = true
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- 每一把钥匙，每一扇门它都能打开。
-- ∀ k, ∀ d, Opens k d
def c0 (w : Nat) : Prop := ∀ k : Fin 3, ∀ d : Fin 3, Opens w k d = true
instance dec_c0 : DecidablePred c0 := fun w => by unfold c0; infer_instance
-- 每一把钥匙，都有一扇门它能打开。
-- ∀ k, ∃ d, Opens k d
def c1 (w : Nat) : Prop := ∀ k : Fin 3, ∃ d : Fin 3, Opens w k d = true
instance dec_c1 : DecidablePred c1 := fun w => by unfold c1; infer_instance
-- 有一把钥匙，每一扇门它都能打开。
-- ∃ k, ∀ d, Opens k d
def c2 (w : Nat) : Prop := ∃ k : Fin 3, ∀ d : Fin 3, Opens w k d = true
instance dec_c2 : DecidablePred c2 := fun w => by unfold c2; infer_instance
-- 有一把钥匙，有一扇门它能打开。
-- ∃ k, ∃ d, Opens k d
def c3 (w : Nat) : Prop := ∃ k : Fin 3, ∃ d : Fin 3, Opens w k d = true
instance dec_c3 : DecidablePred c3 := fun w => by unfold c3; infer_instance
-- 每一扇门，每一把钥匙都能打开它。
-- ∀ d, ∀ k, Opens k d
def c4 (w : Nat) : Prop := ∀ d : Fin 3, ∀ k : Fin 3, Opens w k d = true
instance dec_c4 : DecidablePred c4 := fun w => by unfold c4; infer_instance
-- 每一扇门，都有一把钥匙能打开它。
-- ∀ d, ∃ k, Opens k d
def c5 (w : Nat) : Prop := ∀ d : Fin 3, ∃ k : Fin 3, Opens w k d = true
instance dec_c5 : DecidablePred c5 := fun w => by unfold c5; infer_instance
-- 有一扇门，每一把钥匙都能打开它。
-- ∃ d, ∀ k, Opens k d
def c6 (w : Nat) : Prop := ∃ d : Fin 3, ∀ k : Fin 3, Opens w k d = true
instance dec_c6 : DecidablePred c6 := fun w => by unfold c6; infer_instance
-- 有一扇门，有一把钥匙能打开它。
-- ∃ d, ∃ k, Opens k d
def c7 (w : Nat) : Prop := ∃ d : Fin 3, ∃ k : Fin 3, Opens w k d = true
instance dec_c7 : DecidablePred c7 := fun w => by unfold c7; infer_instance
end L2

namespace L3
def Gift (w : Nat) (x y : Fin 3) : Bool := w.testBit (0 + x.val * 3 + y.val)
-- 原话：每个人都送过礼物。
-- ∀ x, ∃ y, y ≠ x ∧ Gift x y
def intent (w : Nat) : Prop := ∀ x : Fin 3, ∃ y : Fin 3, (y ≠ x) ∧ (Gift w x y = true)
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- 有人给某个人（自己也算）送过礼物。
-- ∃ x, ∃ y, Gift x y
def c0 (w : Nat) : Prop := ∃ x : Fin 3, ∃ y : Fin 3, Gift w x y = true
instance dec_c0 : DecidablePred c0 := fun w => by unfold c0; infer_instance
-- 有人给其他每一个人送过礼物。
-- ∃ x, ∀ y, y ≠ x → Gift x y
def c1 (w : Nat) : Prop := ∃ x : Fin 3, ∀ y : Fin 3, (y ≠ x) → (Gift w x y = true)
instance dec_c1 : DecidablePred c1 := fun w => by unfold c1; infer_instance
-- 有人给另一个人送过礼物。
-- ∃ x, ∃ y, y ≠ x ∧ Gift x y
def c2 (w : Nat) : Prop := ∃ x : Fin 3, ∃ y : Fin 3, (y ≠ x) ∧ (Gift w x y = true)
instance dec_c2 : DecidablePred c2 := fun w => by unfold c2; infer_instance
-- 每个人都给某个人（自己也算）送过礼物。
-- ∀ x, ∃ y, Gift x y
def c3 (w : Nat) : Prop := ∀ x : Fin 3, ∃ y : Fin 3, Gift w x y = true
instance dec_c3 : DecidablePred c3 := fun w => by unfold c3; infer_instance
-- 每个人都给其他每一个人送过礼物。
-- ∀ x, ∀ y, y ≠ x → Gift x y
def c4 (w : Nat) : Prop := ∀ x : Fin 3, ∀ y : Fin 3, (y ≠ x) → (Gift w x y = true)
instance dec_c4 : DecidablePred c4 := fun w => by unfold c4; infer_instance
-- 每个人都给另一个人送过礼物。
-- ∀ x, ∃ y, y ≠ x ∧ Gift x y
def c5 (w : Nat) : Prop := ∀ x : Fin 3, ∃ y : Fin 3, (y ≠ x) ∧ (Gift w x y = true)
instance dec_c5 : DecidablePred c5 := fun w => by unfold c5; infer_instance
end L3

namespace L4
def Late (w : Nat) (x : Fin 3) : Bool := w.testBit (0 + x.val)
def Paid (w : Nat) (x : Fin 3) : Bool := w.testBit (3 + x.val)
-- 原话：没有谁迟到了却没交罚款。
-- ∀ x, Late x → Paid x
def intent (w : Nat) : Prop := ∀ x : Fin 3, (Late w x = true) → (Paid w x = true)
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- 每个人都迟到了。
-- ∀ x, Late x
def c0 (w : Nat) : Prop := ∀ x : Fin 3, Late w x = true
instance dec_c0 : DecidablePred c0 := fun w => by unfold c0; infer_instance
-- 每个人都交了罚款。
-- ∀ x, Paid x
def c1 (w : Nat) : Prop := ∀ x : Fin 3, Paid w x = true
instance dec_c1 : DecidablePred c1 := fun w => by unfold c1; infer_instance
-- 每个人都迟到了，也交了罚款。
-- ∀ x, Late x ∧ Paid x
def c2 (w : Nat) : Prop := ∀ x : Fin 3, (Late w x = true) ∧ (Paid w x = true)
instance dec_c2 : DecidablePred c2 := fun w => by unfold c2; infer_instance
-- 每个迟到的人都迟到了。
-- ∀ x, Late x → Late x
def c3 (w : Nat) : Prop := ∀ x : Fin 3, (Late w x = true) → (Late w x = true)
instance dec_c3 : DecidablePred c3 := fun w => by unfold c3; infer_instance
-- 每个迟到的人都交了罚款。
-- ∀ x, Late x → Paid x
def c4 (w : Nat) : Prop := ∀ x : Fin 3, (Late w x = true) → (Paid w x = true)
instance dec_c4 : DecidablePred c4 := fun w => by unfold c4; infer_instance
-- 每个迟到的人都迟到了，也交了罚款。
-- ∀ x, Late x → Late x ∧ Paid x
def c5 (w : Nat) : Prop := ∀ x : Fin 3, (Late w x = true) → ((Late w x = true) ∧ (Paid w x = true))
instance dec_c5 : DecidablePred c5 := fun w => by unfold c5; infer_instance
-- 有个迟到的人迟到了。
-- ∃ x, Late x ∧ Late x
def c6 (w : Nat) : Prop := ∃ x : Fin 3, (Late w x = true) ∧ (Late w x = true)
instance dec_c6 : DecidablePred c6 := fun w => by unfold c6; infer_instance
-- 有个迟到的人交了罚款。
-- ∃ x, Late x ∧ Paid x
def c7 (w : Nat) : Prop := ∃ x : Fin 3, (Late w x = true) ∧ (Paid w x = true)
instance dec_c7 : DecidablePred c7 := fun w => by unfold c7; infer_instance
-- 有个迟到的人迟到了，也交了罚款。
-- ∃ x, Late x ∧ Late x ∧ Paid x
def c8 (w : Nat) : Prop := ∃ x : Fin 3, (Late w x = true) ∧ ((Late w x = true) ∧ (Paid w x = true))
instance dec_c8 : DecidablePred c8 := fun w => by unfold c8; infer_instance
-- 每个交了罚款的人都迟到了。
-- ∀ x, Paid x → Late x
def c9 (w : Nat) : Prop := ∀ x : Fin 3, (Paid w x = true) → (Late w x = true)
instance dec_c9 : DecidablePred c9 := fun w => by unfold c9; infer_instance
-- 每个交了罚款的人都交了罚款。
-- ∀ x, Paid x → Paid x
def c10 (w : Nat) : Prop := ∀ x : Fin 3, (Paid w x = true) → (Paid w x = true)
instance dec_c10 : DecidablePred c10 := fun w => by unfold c10; infer_instance
-- 每个交了罚款的人都迟到了，也交了罚款。
-- ∀ x, Paid x → Late x ∧ Paid x
def c11 (w : Nat) : Prop := ∀ x : Fin 3, (Paid w x = true) → ((Late w x = true) ∧ (Paid w x = true))
instance dec_c11 : DecidablePred c11 := fun w => by unfold c11; infer_instance
end L4

namespace L7
def Late (w : Nat) (x : Fin 3) : Bool := w.testBit (0 + x.val)
def Paid (w : Nat) (x : Fin 3) : Bool := w.testBit (3 + x.val)
-- 原话：只有迟到的人，才交了罚款。
-- ∀ x, Paid x → Late x
def intent (w : Nat) : Prop := ∀ x : Fin 3, (Paid w x = true) → (Late w x = true)
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- 每个人都迟到了。
-- ∀ x, Late x
def c0 (w : Nat) : Prop := ∀ x : Fin 3, Late w x = true
instance dec_c0 : DecidablePred c0 := fun w => by unfold c0; infer_instance
-- 每个人都交了罚款。
-- ∀ x, Paid x
def c1 (w : Nat) : Prop := ∀ x : Fin 3, Paid w x = true
instance dec_c1 : DecidablePred c1 := fun w => by unfold c1; infer_instance
-- 每个人都迟到了，也交了罚款。
-- ∀ x, Late x ∧ Paid x
def c2 (w : Nat) : Prop := ∀ x : Fin 3, (Late w x = true) ∧ (Paid w x = true)
instance dec_c2 : DecidablePred c2 := fun w => by unfold c2; infer_instance
-- 每个迟到的人都迟到了。
-- ∀ x, Late x → Late x
def c3 (w : Nat) : Prop := ∀ x : Fin 3, (Late w x = true) → (Late w x = true)
instance dec_c3 : DecidablePred c3 := fun w => by unfold c3; infer_instance
-- 每个迟到的人都交了罚款。
-- ∀ x, Late x → Paid x
def c4 (w : Nat) : Prop := ∀ x : Fin 3, (Late w x = true) → (Paid w x = true)
instance dec_c4 : DecidablePred c4 := fun w => by unfold c4; infer_instance
-- 每个迟到的人都迟到了，也交了罚款。
-- ∀ x, Late x → Late x ∧ Paid x
def c5 (w : Nat) : Prop := ∀ x : Fin 3, (Late w x = true) → ((Late w x = true) ∧ (Paid w x = true))
instance dec_c5 : DecidablePred c5 := fun w => by unfold c5; infer_instance
-- 有个迟到的人迟到了。
-- ∃ x, Late x ∧ Late x
def c6 (w : Nat) : Prop := ∃ x : Fin 3, (Late w x = true) ∧ (Late w x = true)
instance dec_c6 : DecidablePred c6 := fun w => by unfold c6; infer_instance
-- 有个迟到的人交了罚款。
-- ∃ x, Late x ∧ Paid x
def c7 (w : Nat) : Prop := ∃ x : Fin 3, (Late w x = true) ∧ (Paid w x = true)
instance dec_c7 : DecidablePred c7 := fun w => by unfold c7; infer_instance
-- 有个迟到的人迟到了，也交了罚款。
-- ∃ x, Late x ∧ Late x ∧ Paid x
def c8 (w : Nat) : Prop := ∃ x : Fin 3, (Late w x = true) ∧ ((Late w x = true) ∧ (Paid w x = true))
instance dec_c8 : DecidablePred c8 := fun w => by unfold c8; infer_instance
-- 每个交了罚款的人都迟到了。
-- ∀ x, Paid x → Late x
def c9 (w : Nat) : Prop := ∀ x : Fin 3, (Paid w x = true) → (Late w x = true)
instance dec_c9 : DecidablePred c9 := fun w => by unfold c9; infer_instance
-- 每个交了罚款的人都交了罚款。
-- ∀ x, Paid x → Paid x
def c10 (w : Nat) : Prop := ∀ x : Fin 3, (Paid w x = true) → (Paid w x = true)
instance dec_c10 : DecidablePred c10 := fun w => by unfold c10; infer_instance
-- 每个交了罚款的人都迟到了，也交了罚款。
-- ∀ x, Paid x → Late x ∧ Paid x
def c11 (w : Nat) : Prop := ∀ x : Fin 3, (Paid w x = true) → ((Late w x = true) ∧ (Paid w x = true))
instance dec_c11 : DecidablePred c11 := fun w => by unfold c11; infer_instance
end L7

namespace L8
def Opens (w : Nat) (x y : Fin 3) : Bool := w.testBit (0 + x.val * 3 + y.val)
-- 原话：没有哪把钥匙，是一扇门都打不开的。
-- ∀ k, ∃ d, Opens k d
def intent (w : Nat) : Prop := ∀ k : Fin 3, ∃ d : Fin 3, Opens w k d = true
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- 每一把钥匙，每一扇门它都能打开。
-- ∀ k, ∀ d, Opens k d
def c0 (w : Nat) : Prop := ∀ k : Fin 3, ∀ d : Fin 3, Opens w k d = true
instance dec_c0 : DecidablePred c0 := fun w => by unfold c0; infer_instance
-- 每一把钥匙，都有一扇门它能打开。
-- ∀ k, ∃ d, Opens k d
def c1 (w : Nat) : Prop := ∀ k : Fin 3, ∃ d : Fin 3, Opens w k d = true
instance dec_c1 : DecidablePred c1 := fun w => by unfold c1; infer_instance
-- 有一把钥匙，每一扇门它都能打开。
-- ∃ k, ∀ d, Opens k d
def c2 (w : Nat) : Prop := ∃ k : Fin 3, ∀ d : Fin 3, Opens w k d = true
instance dec_c2 : DecidablePred c2 := fun w => by unfold c2; infer_instance
-- 有一把钥匙，有一扇门它能打开。
-- ∃ k, ∃ d, Opens k d
def c3 (w : Nat) : Prop := ∃ k : Fin 3, ∃ d : Fin 3, Opens w k d = true
instance dec_c3 : DecidablePred c3 := fun w => by unfold c3; infer_instance
-- 每一扇门，每一把钥匙都能打开它。
-- ∀ d, ∀ k, Opens k d
def c4 (w : Nat) : Prop := ∀ d : Fin 3, ∀ k : Fin 3, Opens w k d = true
instance dec_c4 : DecidablePred c4 := fun w => by unfold c4; infer_instance
-- 每一扇门，都有一把钥匙能打开它。
-- ∀ d, ∃ k, Opens k d
def c5 (w : Nat) : Prop := ∀ d : Fin 3, ∃ k : Fin 3, Opens w k d = true
instance dec_c5 : DecidablePred c5 := fun w => by unfold c5; infer_instance
-- 有一扇门，每一把钥匙都能打开它。
-- ∃ d, ∀ k, Opens k d
def c6 (w : Nat) : Prop := ∃ d : Fin 3, ∀ k : Fin 3, Opens w k d = true
instance dec_c6 : DecidablePred c6 := fun w => by unfold c6; infer_instance
-- 有一扇门，有一把钥匙能打开它。
-- ∃ d, ∃ k, Opens k d
def c7 (w : Nat) : Prop := ∃ d : Fin 3, ∃ k : Fin 3, Opens w k d = true
instance dec_c7 : DecidablePred c7 := fun w => by unfold c7; infer_instance
end L8

namespace L9
def Rain (w : Nat) (x : Fin 3) : Bool := w.testBit (0 + x.val)
def Wet (w : Nat) (x : Fin 3) : Bool := w.testBit (3 + x.val)
-- 原话：下雨的日子，地上都是湿的。
-- ∀ t, Rain t → Wet t
def intent (w : Nat) : Prop := ∀ t : Fin 3, (Rain w t = true) → (Wet w t = true)
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- 地上湿的日子，都下了雨。
-- ∀ t, Wet t → Rain t
def c0 (w : Nat) : Prop := ∀ t : Fin 3, (Wet w t = true) → (Rain w t = true)
instance dec_c0 : DecidablePred c0 := fun w => by unfold c0; infer_instance
-- 地上湿的日子，都没下雨。
-- ∀ t, Wet t → ¬Rain t
def c1 (w : Nat) : Prop := ∀ t : Fin 3, (Wet w t = true) → (¬ (Rain w t = true))
instance dec_c1 : DecidablePred c1 := fun w => by unfold c1; infer_instance
-- 没下雨的日子，地上都是干的。
-- ∀ t, ¬Rain t → ¬Wet t
def c2 (w : Nat) : Prop := ∀ t : Fin 3, (¬ (Rain w t = true)) → (¬ (Wet w t = true))
instance dec_c2 : DecidablePred c2 := fun w => by unfold c2; infer_instance
-- 地上干的日子，都下了雨。
-- ∀ t, ¬Wet t → Rain t
def c3 (w : Nat) : Prop := ∀ t : Fin 3, (¬ (Wet w t = true)) → (Rain w t = true)
instance dec_c3 : DecidablePred c3 := fun w => by unfold c3; infer_instance
-- 地上干的日子，都没下雨。
-- ∀ t, ¬Wet t → ¬Rain t
def c4 (w : Nat) : Prop := ∀ t : Fin 3, (¬ (Wet w t = true)) → (¬ (Rain w t = true))
instance dec_c4 : DecidablePred c4 := fun w => by unfold c4; infer_instance
-- 下雨的日子，地上都是干的。
-- ∀ t, Rain t → ¬Wet t
def c5 (w : Nat) : Prop := ∀ t : Fin 3, (Rain w t = true) → (¬ (Wet w t = true))
instance dec_c5 : DecidablePred c5 := fun w => by unfold c5; infer_instance
end L9

namespace L10
def Gift (w : Nat) (x y : Fin 3) : Bool := w.testBit (0 + x.val * 3 + y.val)
-- 原话：送出去的礼物，都有回礼。
-- ∀ y, ∀ x, x ≠ y → Gift x y → Gift y x
def intent (w : Nat) : Prop := ∀ y : Fin 3, ∀ x : Fin 3, (x ≠ y) → ((Gift w x y = true) → (Gift w y x = true))
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- 每个送过别人礼物的人，都给送他礼物的人回了礼。
-- ∀ y, (∃ x, x ≠ y ∧ Gift y x) → (∀ z, z ≠ y → Gift z y → Gift y z)
def c0 (w : Nat) : Prop := ∀ y : Fin 3, (∃ x : Fin 3, (x ≠ y) ∧ (Gift w y x = true)) → (∀ z : Fin 3, (z ≠ y) → ((Gift w z y = true) → (Gift w y z = true)))
instance dec_c0 : DecidablePred c0 := fun w => by unfold c0; infer_instance
-- 每个送过别人礼物的人，都收到过别人礼物。
-- ∀ y, (∃ x, x ≠ y ∧ Gift y x) → (∃ z, z ≠ y ∧ Gift z y)
def c1 (w : Nat) : Prop := ∀ y : Fin 3, (∃ x : Fin 3, (x ≠ y) ∧ (Gift w y x = true)) → (∃ z : Fin 3, (z ≠ y) ∧ (Gift w z y = true))
instance dec_c1 : DecidablePred c1 := fun w => by unfold c1; infer_instance
-- 每个送过别人礼物的人，都送过别人礼物。
-- ∀ y, (∃ x, x ≠ y ∧ Gift y x) → (∃ z, z ≠ y ∧ Gift y z)
def c2 (w : Nat) : Prop := ∀ y : Fin 3, (∃ x : Fin 3, (x ≠ y) ∧ (Gift w y x = true)) → (∃ z : Fin 3, (z ≠ y) ∧ (Gift w y z = true))
instance dec_c2 : DecidablePred c2 := fun w => by unfold c2; infer_instance
-- 每个人都给送他礼物的人回了礼。
-- ∀ y, ∀ z, z ≠ y → Gift z y → Gift y z
def c3 (w : Nat) : Prop := ∀ y : Fin 3, ∀ z : Fin 3, (z ≠ y) → ((Gift w z y = true) → (Gift w y z = true))
instance dec_c3 : DecidablePred c3 := fun w => by unfold c3; infer_instance
-- 每个人都收到过别人礼物。
-- ∀ y, ∃ z, z ≠ y ∧ Gift z y
def c4 (w : Nat) : Prop := ∀ y : Fin 3, ∃ z : Fin 3, (z ≠ y) ∧ (Gift w z y = true)
instance dec_c4 : DecidablePred c4 := fun w => by unfold c4; infer_instance
-- 每个人都送过别人礼物。
-- ∀ y, ∃ z, z ≠ y ∧ Gift y z
def c5 (w : Nat) : Prop := ∀ y : Fin 3, ∃ z : Fin 3, (z ≠ y) ∧ (Gift w y z = true)
instance dec_c5 : DecidablePred c5 := fun w => by unfold c5; infer_instance
-- 每个收到过别人礼物的人，都给送他礼物的人回了礼。
-- ∀ y, (∃ x, x ≠ y ∧ Gift x y) → (∀ z, z ≠ y → Gift z y → Gift y z)
def c6 (w : Nat) : Prop := ∀ y : Fin 3, (∃ x : Fin 3, (x ≠ y) ∧ (Gift w x y = true)) → (∀ z : Fin 3, (z ≠ y) → ((Gift w z y = true) → (Gift w y z = true)))
instance dec_c6 : DecidablePred c6 := fun w => by unfold c6; infer_instance
-- 每个收到过别人礼物的人，都收到过别人礼物。
-- ∀ y, (∃ x, x ≠ y ∧ Gift x y) → (∃ z, z ≠ y ∧ Gift z y)
def c7 (w : Nat) : Prop := ∀ y : Fin 3, (∃ x : Fin 3, (x ≠ y) ∧ (Gift w x y = true)) → (∃ z : Fin 3, (z ≠ y) ∧ (Gift w z y = true))
instance dec_c7 : DecidablePred c7 := fun w => by unfold c7; infer_instance
-- 每个收到过别人礼物的人，都送过别人礼物。
-- ∀ y, (∃ x, x ≠ y ∧ Gift x y) → (∃ z, z ≠ y ∧ Gift y z)
def c8 (w : Nat) : Prop := ∀ y : Fin 3, (∃ x : Fin 3, (x ≠ y) ∧ (Gift w x y = true)) → (∃ z : Fin 3, (z ≠ y) ∧ (Gift w y z = true))
instance dec_c8 : DecidablePred c8 := fun w => by unfold c8; infer_instance
end L10

namespace L5
def Opens (w : Nat) (x y : Fin 3) : Bool := w.testBit (0 + x.val * 3 + y.val)
-- 原话：每扇门都有钥匙能打开。
-- ∀ d, ∃ k, Opens k d
def intent (w : Nat) : Prop := ∀ d : Fin 3, ∃ k : Fin 3, Opens w k d = true
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- 较真：有一把钥匙，每一扇门它都能打开。
-- ∃ k, ∀ d, Opens k d
def ai (w : Nat) : Prop := ∃ k : Fin 3, ∀ d : Fin 3, Opens w k d = true
instance dec_ai : DecidablePred ai := fun w => by unfold ai; infer_instance
end L5

namespace L6
def Rain (w : Nat) (x : Fin 3) : Bool := w.testBit (0 + x.val)
def Wet (w : Nat) (x : Fin 3) : Bool := w.testBit (3 + x.val)
-- 原话：下雨的日子，地上都是湿的。
-- ∀ t, Rain t → Wet t
def intent (w : Nat) : Prop := ∀ t : Fin 3, (Rain w t = true) → (Wet w t = true)
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- 较真：地上湿的日子，都下过雨。
-- ∀ t, Wet t → Rain t
def ai (w : Nat) : Prop := ∀ t : Fin 3, (Wet w t = true) → (Rain w t = true)
instance dec_ai : DecidablePred ai := fun w => by unfold ai; infer_instance
end L6

namespace L11
def Trash (w : Nat) (x : Fin 3) : Bool := w.testBit (0 + x.val)
-- 原话：不是每个人都倒过垃圾。
-- ¬(∀ x, Trash x)
def intent (w : Nat) : Prop := ¬ (∀ x : Fin 3, Trash w x = true)
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- 每个人都没倒过垃圾。
-- ∀ x, ¬Trash x
def c0 (w : Nat) : Prop := ∀ x : Fin 3, ¬ (Trash w x = true)
instance dec_c0 : DecidablePred c0 := fun w => by unfold c0; infer_instance
-- 每个人都倒过垃圾。
-- ∀ x, Trash x
def c1 (w : Nat) : Prop := ∀ x : Fin 3, Trash w x = true
instance dec_c1 : DecidablePred c1 := fun w => by unfold c1; infer_instance
-- 有人没倒过垃圾。
-- ∃ x, ¬Trash x
def c2 (w : Nat) : Prop := ∃ x : Fin 3, ¬ (Trash w x = true)
instance dec_c2 : DecidablePred c2 := fun w => by unfold c2; infer_instance
-- 有人倒过垃圾。
-- ∃ x, Trash x
def c3 (w : Nat) : Prop := ∃ x : Fin 3, Trash w x = true
instance dec_c3 : DecidablePred c3 := fun w => by unfold c3; infer_instance
-- 没有人没倒过垃圾。
-- ¬(∃ x, ¬Trash x)
def c4 (w : Nat) : Prop := ¬ (∃ x : Fin 3, ¬ (Trash w x = true))
instance dec_c4 : DecidablePred c4 := fun w => by unfold c4; infer_instance
-- 没有人倒过垃圾。
-- ¬(∃ x, Trash x)
def c5 (w : Nat) : Prop := ¬ (∃ x : Fin 3, Trash w x = true)
instance dec_c5 : DecidablePred c5 := fun w => by unfold c5; infer_instance
end L11

namespace L12
def Late (w : Nat) (x : Fin 3) : Bool := w.testBit (0 + x.val)
def Paid (w : Nat) (x : Fin 3) : Bool := w.testBit (3 + x.val)
-- 原话：迟到的人，并不是个个都交了罚款。
-- ¬(∀ x, Late x → Paid x)
def intent (w : Nat) : Prop := ¬ (∀ x : Fin 3, (Late w x = true) → (Paid w x = true))
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- 有个迟到的人交了罚款。
-- ∃ x, Late x ∧ Paid x
def c0 (w : Nat) : Prop := ∃ x : Fin 3, (Late w x = true) ∧ (Paid w x = true)
instance dec_c0 : DecidablePred c0 := fun w => by unfold c0; infer_instance
-- 有个迟到的人没交罚款。
-- ∃ x, Late x ∧ ¬Paid x
def c1 (w : Nat) : Prop := ∃ x : Fin 3, (Late w x = true) ∧ (¬ (Paid w x = true))
instance dec_c1 : DecidablePred c1 := fun w => by unfold c1; infer_instance
-- 每个迟到的人都交了罚款。
-- ∀ x, Late x → Paid x
def c2 (w : Nat) : Prop := ∀ x : Fin 3, (Late w x = true) → (Paid w x = true)
instance dec_c2 : DecidablePred c2 := fun w => by unfold c2; infer_instance
-- 每个迟到的人都没交罚款。
-- ∀ x, Late x → ¬Paid x
def c3 (w : Nat) : Prop := ∀ x : Fin 3, (Late w x = true) → (¬ (Paid w x = true))
instance dec_c3 : DecidablePred c3 := fun w => by unfold c3; infer_instance
-- 有人交了罚款。
-- ∃ x, Paid x
def c4 (w : Nat) : Prop := ∃ x : Fin 3, Paid w x = true
instance dec_c4 : DecidablePred c4 := fun w => by unfold c4; infer_instance
-- 有人没交罚款。
-- ∃ x, ¬Paid x
def c5 (w : Nat) : Prop := ∃ x : Fin 3, ¬ (Paid w x = true)
instance dec_c5 : DecidablePred c5 := fun w => by unfold c5; infer_instance
-- 每个人都交了罚款。
-- ∀ x, Paid x
def c6 (w : Nat) : Prop := ∀ x : Fin 3, Paid w x = true
instance dec_c6 : DecidablePred c6 := fun w => by unfold c6; infer_instance
-- 每个人都没交罚款。
-- ∀ x, ¬Paid x
def c7 (w : Nat) : Prop := ∀ x : Fin 3, ¬ (Paid w x = true)
instance dec_c7 : DecidablePred c7 := fun w => by unfold c7; infer_instance
end L12

namespace L13
def Late (w : Nat) (x : Fin 3) : Bool := w.testBit (0 + x.val)
def Paid (w : Nat) (x : Fin 3) : Bool := w.testBit (3 + x.val)
-- 原话：有人迟到了，也有人交了罚款。
-- (∃ x, Late x) ∧ (∃ y, Paid y)
def intent (w : Nat) : Prop := (∃ x : Fin 3, Late w x = true) ∧ (∃ y : Fin 3, Paid w y = true)
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- 较真：有人迟到了，也交了罚款。
-- ∃ x, Late x ∧ Paid x
def ai (w : Nat) : Prop := ∃ x : Fin 3, (Late w x = true) ∧ (Paid w x = true)
instance dec_ai : DecidablePred ai := fun w => by unfold ai; infer_instance
end L13

namespace L14
def Trash (w : Nat) (x : Fin 3) : Bool := w.testBit (0 + x.val)
-- 原话：倒过垃圾的，不止一个人。
-- ∃ x, ∃ y, x ≠ y ∧ Trash x ∧ Trash y
def intent (w : Nat) : Prop := ∃ x : Fin 3, ∃ y : Fin 3, (x ≠ y) ∧ ((Trash w x = true) ∧ (Trash w y = true))
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- 只有一个人倒过垃圾。
-- ∃ x, Trash x ∧ (∀ y, y ≠ x → ¬Trash y)
def c0 (w : Nat) : Prop := ∃ x : Fin 3, (Trash w x = true) ∧ (∀ y : Fin 3, (y ≠ x) → (¬ (Trash w y = true)))
instance dec_c0 : DecidablePred c0 := fun w => by unfold c0; infer_instance
-- 只有一个人没倒过垃圾。
-- ∃ x, ¬Trash x ∧ (∀ y, y ≠ x → ¬(¬Trash y))
def c1 (w : Nat) : Prop := ∃ x : Fin 3, (¬ (Trash w x = true)) ∧ (∀ y : Fin 3, (y ≠ x) → (¬ (¬ (Trash w y = true))))
instance dec_c1 : DecidablePred c1 := fun w => by unfold c1; infer_instance
-- 正好两个人倒过垃圾。
-- ∃ x, ∃ y, x ≠ y ∧ Trash x ∧ Trash y ∧ (∀ z, z ≠ x → z ≠ y → ¬Trash z)
def c2 (w : Nat) : Prop := ∃ x : Fin 3, ∃ y : Fin 3, (x ≠ y) ∧ ((Trash w x = true) ∧ ((Trash w y = true) ∧ (∀ z : Fin 3, (z ≠ x) → ((z ≠ y) → (¬ (Trash w z = true))))))
instance dec_c2 : DecidablePred c2 := fun w => by unfold c2; infer_instance
-- 正好两个人没倒过垃圾。
-- ∃ x, ∃ y, x ≠ y ∧ ¬Trash x ∧ ¬Trash y ∧ (∀ z, z ≠ x → z ≠ y → ¬(¬Trash z))
def c3 (w : Nat) : Prop := ∃ x : Fin 3, ∃ y : Fin 3, (x ≠ y) ∧ ((¬ (Trash w x = true)) ∧ ((¬ (Trash w y = true)) ∧ (∀ z : Fin 3, (z ≠ x) → ((z ≠ y) → (¬ (¬ (Trash w z = true)))))))
instance dec_c3 : DecidablePred c3 := fun w => by unfold c3; infer_instance
-- 至少两个人倒过垃圾。
-- ∃ x, ∃ y, x ≠ y ∧ Trash x ∧ Trash y
def c4 (w : Nat) : Prop := ∃ x : Fin 3, ∃ y : Fin 3, (x ≠ y) ∧ ((Trash w x = true) ∧ (Trash w y = true))
instance dec_c4 : DecidablePred c4 := fun w => by unfold c4; infer_instance
-- 至少两个人没倒过垃圾。
-- ∃ x, ∃ y, x ≠ y ∧ ¬Trash x ∧ ¬Trash y
def c5 (w : Nat) : Prop := ∃ x : Fin 3, ∃ y : Fin 3, (x ≠ y) ∧ ((¬ (Trash w x = true)) ∧ (¬ (Trash w y = true)))
instance dec_c5 : DecidablePred c5 := fun w => by unfold c5; infer_instance
-- 每个人都倒过垃圾。
-- ∀ x, Trash x
def c6 (w : Nat) : Prop := ∀ x : Fin 3, Trash w x = true
instance dec_c6 : DecidablePred c6 := fun w => by unfold c6; infer_instance
-- 每个人都没倒过垃圾。
-- ∀ x, ¬Trash x
def c7 (w : Nat) : Prop := ∀ x : Fin 3, ¬ (Trash w x = true)
instance dec_c7 : DecidablePred c7 := fun w => by unfold c7; infer_instance
end L14

namespace L15
def Trash (w : Nat) (x : Fin 3) : Bool := w.testBit (0 + x.val)
-- 原话：没倒过垃圾的，最多一个人。
-- ∀ x, ∀ y, x ≠ y → ¬Trash x → ¬(¬Trash y)
def intent (w : Nat) : Prop := ∀ x : Fin 3, ∀ y : Fin 3, (x ≠ y) → ((¬ (Trash w x = true)) → (¬ (¬ (Trash w y = true))))
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- 较真：正好有一个人没倒过垃圾。
-- ∃ x, ¬Trash x ∧ (∀ y, y ≠ x → ¬(¬Trash y))
def ai (w : Nat) : Prop := ∃ x : Fin 3, (¬ (Trash w x = true)) ∧ (∀ y : Fin 3, (y ≠ x) → (¬ (¬ (Trash w y = true))))
instance dec_ai : DecidablePred ai := fun w => by unfold ai; infer_instance
end L15

namespace L16
def Opens (w : Nat) (x y : Fin 3) : Bool := w.testBit (0 + x.val * 3 + y.val)
-- 原话：每把钥匙，都正好能开一扇门。
-- ∀ k, ∃ d, Opens k d ∧ (∀ e, e ≠ d → ¬Opens k e)
def intent (w : Nat) : Prop := ∀ k : Fin 3, ∃ d : Fin 3, (Opens w k d = true) ∧ (∀ e : Fin 3, (e ≠ d) → (¬ (Opens w k e = true)))
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- 较真：每把钥匙，都至少能开一扇门。
-- ∀ k, ∃ d, Opens k d
def ai (w : Nat) : Prop := ∀ k : Fin 3, ∃ d : Fin 3, Opens w k d = true
instance dec_ai : DecidablePred ai := fun w => by unfold ai; infer_instance
end L16

namespace L17
def Opens (w : Nat) (x y : Fin 3) : Bool := w.testBit (0 + x.val * 3 + y.val)
-- 原话：不是每扇门，都有钥匙能打开。
-- ¬(∀ d, ∃ k, Opens k d)
def intent (w : Nat) : Prop := ¬ (∀ d : Fin 3, ∃ k : Fin 3, Opens w k d = true)
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- 每一把钥匙，每一扇门它都打不开。
-- ∀ k, ∀ d, ¬Opens k d
def c0 (w : Nat) : Prop := ∀ k : Fin 3, ∀ d : Fin 3, ¬ (Opens w k d = true)
instance dec_c0 : DecidablePred c0 := fun w => by unfold c0; infer_instance
-- 每一把钥匙，每一扇门它都能打开。
-- ∀ k, ∀ d, Opens k d
def c1 (w : Nat) : Prop := ∀ k : Fin 3, ∀ d : Fin 3, Opens w k d = true
instance dec_c1 : DecidablePred c1 := fun w => by unfold c1; infer_instance
-- 每一把钥匙，都有一扇门它打不开。
-- ∀ k, ∃ d, ¬Opens k d
def c2 (w : Nat) : Prop := ∀ k : Fin 3, ∃ d : Fin 3, ¬ (Opens w k d = true)
instance dec_c2 : DecidablePred c2 := fun w => by unfold c2; infer_instance
-- 每一把钥匙，都有一扇门它能打开。
-- ∀ k, ∃ d, Opens k d
def c3 (w : Nat) : Prop := ∀ k : Fin 3, ∃ d : Fin 3, Opens w k d = true
instance dec_c3 : DecidablePred c3 := fun w => by unfold c3; infer_instance
-- 有一把钥匙，每一扇门它都打不开。
-- ∃ k, ∀ d, ¬Opens k d
def c4 (w : Nat) : Prop := ∃ k : Fin 3, ∀ d : Fin 3, ¬ (Opens w k d = true)
instance dec_c4 : DecidablePred c4 := fun w => by unfold c4; infer_instance
-- 有一把钥匙，每一扇门它都能打开。
-- ∃ k, ∀ d, Opens k d
def c5 (w : Nat) : Prop := ∃ k : Fin 3, ∀ d : Fin 3, Opens w k d = true
instance dec_c5 : DecidablePred c5 := fun w => by unfold c5; infer_instance
-- 有一把钥匙，有一扇门它打不开。
-- ∃ k, ∃ d, ¬Opens k d
def c6 (w : Nat) : Prop := ∃ k : Fin 3, ∃ d : Fin 3, ¬ (Opens w k d = true)
instance dec_c6 : DecidablePred c6 := fun w => by unfold c6; infer_instance
-- 有一把钥匙，有一扇门它能打开。
-- ∃ k, ∃ d, Opens k d
def c7 (w : Nat) : Prop := ∃ k : Fin 3, ∃ d : Fin 3, Opens w k d = true
instance dec_c7 : DecidablePred c7 := fun w => by unfold c7; infer_instance
-- 每一扇门，每一把钥匙都打不开它。
-- ∀ d, ∀ k, ¬Opens k d
def c8 (w : Nat) : Prop := ∀ d : Fin 3, ∀ k : Fin 3, ¬ (Opens w k d = true)
instance dec_c8 : DecidablePred c8 := fun w => by unfold c8; infer_instance
-- 每一扇门，每一把钥匙都能打开它。
-- ∀ d, ∀ k, Opens k d
def c9 (w : Nat) : Prop := ∀ d : Fin 3, ∀ k : Fin 3, Opens w k d = true
instance dec_c9 : DecidablePred c9 := fun w => by unfold c9; infer_instance
-- 每一扇门，都有一把钥匙打不开它。
-- ∀ d, ∃ k, ¬Opens k d
def c10 (w : Nat) : Prop := ∀ d : Fin 3, ∃ k : Fin 3, ¬ (Opens w k d = true)
instance dec_c10 : DecidablePred c10 := fun w => by unfold c10; infer_instance
-- 每一扇门，都有一把钥匙能打开它。
-- ∀ d, ∃ k, Opens k d
def c11 (w : Nat) : Prop := ∀ d : Fin 3, ∃ k : Fin 3, Opens w k d = true
instance dec_c11 : DecidablePred c11 := fun w => by unfold c11; infer_instance
-- 有一扇门，每一把钥匙都打不开它。
-- ∃ d, ∀ k, ¬Opens k d
def c12 (w : Nat) : Prop := ∃ d : Fin 3, ∀ k : Fin 3, ¬ (Opens w k d = true)
instance dec_c12 : DecidablePred c12 := fun w => by unfold c12; infer_instance
-- 有一扇门，每一把钥匙都能打开它。
-- ∃ d, ∀ k, Opens k d
def c13 (w : Nat) : Prop := ∃ d : Fin 3, ∀ k : Fin 3, Opens w k d = true
instance dec_c13 : DecidablePred c13 := fun w => by unfold c13; infer_instance
-- 有一扇门，有一把钥匙打不开它。
-- ∃ d, ∃ k, ¬Opens k d
def c14 (w : Nat) : Prop := ∃ d : Fin 3, ∃ k : Fin 3, ¬ (Opens w k d = true)
instance dec_c14 : DecidablePred c14 := fun w => by unfold c14; infer_instance
-- 有一扇门，有一把钥匙能打开它。
-- ∃ d, ∃ k, Opens k d
def c15 (w : Nat) : Prop := ∃ d : Fin 3, ∃ k : Fin 3, Opens w k d = true
instance dec_c15 : DecidablePred c15 := fun w => by unfold c15; infer_instance
end L17

namespace L18
def Gift (w : Nat) (x y : Fin 3) : Bool := w.testBit (0 + x.val * 3 + y.val)
-- 原话：每个人都收到过别人送的礼物。
-- ∀ y, ∃ x, x ≠ y ∧ Gift x y
def intent (w : Nat) : Prop := ∀ y : Fin 3, ∃ x : Fin 3, (x ≠ y) ∧ (Gift w x y = true)
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- 较真：每个人都给别人送过礼物。
-- ∀ x, ∃ y, y ≠ x ∧ Gift x y
def ai (w : Nat) : Prop := ∀ x : Fin 3, ∃ y : Fin 3, (y ≠ x) ∧ (Gift w x y = true)
instance dec_ai : DecidablePred ai := fun w => by unfold ai; infer_instance
end L18

namespace L19
def Gift (w : Nat) (x y : Fin 3) : Bool := w.testBit (0 + x.val * 3 + y.val)
-- 原话：大家都给同一个人送过礼物。
-- ∃ x, ∀ y, y ≠ x → Gift y x
def intent (w : Nat) : Prop := ∃ x : Fin 3, ∀ y : Fin 3, (y ≠ x) → (Gift w y x = true)
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- 每个人都收到过别人的礼物。
-- ∀ x, ∃ y, y ≠ x ∧ Gift y x
def c0 (w : Nat) : Prop := ∀ x : Fin 3, ∃ y : Fin 3, (y ≠ x) ∧ (Gift w y x = true)
instance dec_c0 : DecidablePred c0 := fun w => by unfold c0; infer_instance
-- 每个人都给其他每个人送过礼物。
-- ∀ x, ∀ y, y ≠ x → Gift x y
def c1 (w : Nat) : Prop := ∀ x : Fin 3, ∀ y : Fin 3, (y ≠ x) → (Gift w x y = true)
instance dec_c1 : DecidablePred c1 := fun w => by unfold c1; infer_instance
-- 每个人都给别人送过礼物。
-- ∀ x, ∃ y, y ≠ x ∧ Gift x y
def c2 (w : Nat) : Prop := ∀ x : Fin 3, ∃ y : Fin 3, (y ≠ x) ∧ (Gift w x y = true)
instance dec_c2 : DecidablePred c2 := fun w => by unfold c2; infer_instance
-- 每个人都收到过其他每个人的礼物。
-- ∀ x, ∀ y, y ≠ x → Gift y x
def c3 (w : Nat) : Prop := ∀ x : Fin 3, ∀ y : Fin 3, (y ≠ x) → (Gift w y x = true)
instance dec_c3 : DecidablePred c3 := fun w => by unfold c3; infer_instance
-- 有一个人收到过别人的礼物。
-- ∃ x, ∃ y, y ≠ x ∧ Gift y x
def c4 (w : Nat) : Prop := ∃ x : Fin 3, ∃ y : Fin 3, (y ≠ x) ∧ (Gift w y x = true)
instance dec_c4 : DecidablePred c4 := fun w => by unfold c4; infer_instance
-- 有一个人给其他每个人送过礼物。
-- ∃ x, ∀ y, y ≠ x → Gift x y
def c5 (w : Nat) : Prop := ∃ x : Fin 3, ∀ y : Fin 3, (y ≠ x) → (Gift w x y = true)
instance dec_c5 : DecidablePred c5 := fun w => by unfold c5; infer_instance
-- 有一个人给别人送过礼物。
-- ∃ x, ∃ y, y ≠ x ∧ Gift x y
def c6 (w : Nat) : Prop := ∃ x : Fin 3, ∃ y : Fin 3, (y ≠ x) ∧ (Gift w x y = true)
instance dec_c6 : DecidablePred c6 := fun w => by unfold c6; infer_instance
-- 有一个人收到过其他每个人的礼物。
-- ∃ x, ∀ y, y ≠ x → Gift y x
def c7 (w : Nat) : Prop := ∃ x : Fin 3, ∀ y : Fin 3, (y ≠ x) → (Gift w y x = true)
instance dec_c7 : DecidablePred c7 := fun w => by unfold c7; infer_instance
end L19

namespace L20
def Rain (w : Nat) (x : Fin 3) : Bool := w.testBit (0 + x.val)
def Wet (w : Nat) (x : Fin 3) : Bool := w.testBit (3 + x.val)
-- 原话：下雨的日子，正好就是地上湿的日子。
-- ∀ t, (Rain t → Wet t) ∧ (Wet t → Rain t)
def intent (w : Nat) : Prop := ∀ t : Fin 3, ((Rain w t = true) → (Wet w t = true)) ∧ ((Wet w t = true) → (Rain w t = true))
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- 较真：地上湿的日子，都下过雨。
-- ∀ t, Wet t → Rain t
def ai (w : Nat) : Prop := ∀ t : Fin 3, (Wet w t = true) → (Rain w t = true)
instance dec_ai : DecidablePred ai := fun w => by unfold ai; infer_instance
end L20

/-! ## 真值表：第 w 个字符是 1，表示这句话在第 w 种情况下是对的 -/
#eval IO.println s!"T L1 intent {table 8 L1.intent}"
#eval IO.println s!"T L1 c0 {table 8 L1.c0}"
#eval IO.println s!"T L1 c1 {table 8 L1.c1}"
#eval IO.println s!"T L1 c2 {table 8 L1.c2}"
#eval IO.println s!"T L1 c3 {table 8 L1.c3}"
#eval IO.println s!"T L2 intent {table 512 L2.intent}"
#eval IO.println s!"T L2 c0 {table 512 L2.c0}"
#eval IO.println s!"T L2 c1 {table 512 L2.c1}"
#eval IO.println s!"T L2 c2 {table 512 L2.c2}"
#eval IO.println s!"T L2 c3 {table 512 L2.c3}"
#eval IO.println s!"T L2 c4 {table 512 L2.c4}"
#eval IO.println s!"T L2 c5 {table 512 L2.c5}"
#eval IO.println s!"T L2 c6 {table 512 L2.c6}"
#eval IO.println s!"T L2 c7 {table 512 L2.c7}"
#eval IO.println s!"T L3 intent {table 512 L3.intent}"
#eval IO.println s!"T L3 c0 {table 512 L3.c0}"
#eval IO.println s!"T L3 c1 {table 512 L3.c1}"
#eval IO.println s!"T L3 c2 {table 512 L3.c2}"
#eval IO.println s!"T L3 c3 {table 512 L3.c3}"
#eval IO.println s!"T L3 c4 {table 512 L3.c4}"
#eval IO.println s!"T L3 c5 {table 512 L3.c5}"
#eval IO.println s!"T L4 intent {table 64 L4.intent}"
#eval IO.println s!"T L4 c0 {table 64 L4.c0}"
#eval IO.println s!"T L4 c1 {table 64 L4.c1}"
#eval IO.println s!"T L4 c2 {table 64 L4.c2}"
#eval IO.println s!"T L4 c3 {table 64 L4.c3}"
#eval IO.println s!"T L4 c4 {table 64 L4.c4}"
#eval IO.println s!"T L4 c5 {table 64 L4.c5}"
#eval IO.println s!"T L4 c6 {table 64 L4.c6}"
#eval IO.println s!"T L4 c7 {table 64 L4.c7}"
#eval IO.println s!"T L4 c8 {table 64 L4.c8}"
#eval IO.println s!"T L4 c9 {table 64 L4.c9}"
#eval IO.println s!"T L4 c10 {table 64 L4.c10}"
#eval IO.println s!"T L4 c11 {table 64 L4.c11}"
#eval IO.println s!"T L7 intent {table 64 L7.intent}"
#eval IO.println s!"T L7 c0 {table 64 L7.c0}"
#eval IO.println s!"T L7 c1 {table 64 L7.c1}"
#eval IO.println s!"T L7 c2 {table 64 L7.c2}"
#eval IO.println s!"T L7 c3 {table 64 L7.c3}"
#eval IO.println s!"T L7 c4 {table 64 L7.c4}"
#eval IO.println s!"T L7 c5 {table 64 L7.c5}"
#eval IO.println s!"T L7 c6 {table 64 L7.c6}"
#eval IO.println s!"T L7 c7 {table 64 L7.c7}"
#eval IO.println s!"T L7 c8 {table 64 L7.c8}"
#eval IO.println s!"T L7 c9 {table 64 L7.c9}"
#eval IO.println s!"T L7 c10 {table 64 L7.c10}"
#eval IO.println s!"T L7 c11 {table 64 L7.c11}"
#eval IO.println s!"T L8 intent {table 512 L8.intent}"
#eval IO.println s!"T L8 c0 {table 512 L8.c0}"
#eval IO.println s!"T L8 c1 {table 512 L8.c1}"
#eval IO.println s!"T L8 c2 {table 512 L8.c2}"
#eval IO.println s!"T L8 c3 {table 512 L8.c3}"
#eval IO.println s!"T L8 c4 {table 512 L8.c4}"
#eval IO.println s!"T L8 c5 {table 512 L8.c5}"
#eval IO.println s!"T L8 c6 {table 512 L8.c6}"
#eval IO.println s!"T L8 c7 {table 512 L8.c7}"
#eval IO.println s!"T L9 intent {table 64 L9.intent}"
#eval IO.println s!"T L9 c0 {table 64 L9.c0}"
#eval IO.println s!"T L9 c1 {table 64 L9.c1}"
#eval IO.println s!"T L9 c2 {table 64 L9.c2}"
#eval IO.println s!"T L9 c3 {table 64 L9.c3}"
#eval IO.println s!"T L9 c4 {table 64 L9.c4}"
#eval IO.println s!"T L9 c5 {table 64 L9.c5}"
#eval IO.println s!"T L10 intent {table 512 L10.intent}"
#eval IO.println s!"T L10 c0 {table 512 L10.c0}"
#eval IO.println s!"T L10 c1 {table 512 L10.c1}"
#eval IO.println s!"T L10 c2 {table 512 L10.c2}"
#eval IO.println s!"T L10 c3 {table 512 L10.c3}"
#eval IO.println s!"T L10 c4 {table 512 L10.c4}"
#eval IO.println s!"T L10 c5 {table 512 L10.c5}"
#eval IO.println s!"T L10 c6 {table 512 L10.c6}"
#eval IO.println s!"T L10 c7 {table 512 L10.c7}"
#eval IO.println s!"T L10 c8 {table 512 L10.c8}"
#eval IO.println s!"T L5 intent {table 512 L5.intent}"
#eval IO.println s!"T L5 ai {table 512 L5.ai}"
#eval IO.println s!"T L6 intent {table 64 L6.intent}"
#eval IO.println s!"T L6 ai {table 64 L6.ai}"
#eval IO.println s!"T L11 intent {table 8 L11.intent}"
#eval IO.println s!"T L11 c0 {table 8 L11.c0}"
#eval IO.println s!"T L11 c1 {table 8 L11.c1}"
#eval IO.println s!"T L11 c2 {table 8 L11.c2}"
#eval IO.println s!"T L11 c3 {table 8 L11.c3}"
#eval IO.println s!"T L11 c4 {table 8 L11.c4}"
#eval IO.println s!"T L11 c5 {table 8 L11.c5}"
#eval IO.println s!"T L12 intent {table 64 L12.intent}"
#eval IO.println s!"T L12 c0 {table 64 L12.c0}"
#eval IO.println s!"T L12 c1 {table 64 L12.c1}"
#eval IO.println s!"T L12 c2 {table 64 L12.c2}"
#eval IO.println s!"T L12 c3 {table 64 L12.c3}"
#eval IO.println s!"T L12 c4 {table 64 L12.c4}"
#eval IO.println s!"T L12 c5 {table 64 L12.c5}"
#eval IO.println s!"T L12 c6 {table 64 L12.c6}"
#eval IO.println s!"T L12 c7 {table 64 L12.c7}"
#eval IO.println s!"T L13 intent {table 64 L13.intent}"
#eval IO.println s!"T L13 ai {table 64 L13.ai}"
#eval IO.println s!"T L14 intent {table 8 L14.intent}"
#eval IO.println s!"T L14 c0 {table 8 L14.c0}"
#eval IO.println s!"T L14 c1 {table 8 L14.c1}"
#eval IO.println s!"T L14 c2 {table 8 L14.c2}"
#eval IO.println s!"T L14 c3 {table 8 L14.c3}"
#eval IO.println s!"T L14 c4 {table 8 L14.c4}"
#eval IO.println s!"T L14 c5 {table 8 L14.c5}"
#eval IO.println s!"T L14 c6 {table 8 L14.c6}"
#eval IO.println s!"T L14 c7 {table 8 L14.c7}"
#eval IO.println s!"T L15 intent {table 8 L15.intent}"
#eval IO.println s!"T L15 ai {table 8 L15.ai}"
#eval IO.println s!"T L16 intent {table 512 L16.intent}"
#eval IO.println s!"T L16 ai {table 512 L16.ai}"
#eval IO.println s!"T L17 intent {table 512 L17.intent}"
#eval IO.println s!"T L17 c0 {table 512 L17.c0}"
#eval IO.println s!"T L17 c1 {table 512 L17.c1}"
#eval IO.println s!"T L17 c2 {table 512 L17.c2}"
#eval IO.println s!"T L17 c3 {table 512 L17.c3}"
#eval IO.println s!"T L17 c4 {table 512 L17.c4}"
#eval IO.println s!"T L17 c5 {table 512 L17.c5}"
#eval IO.println s!"T L17 c6 {table 512 L17.c6}"
#eval IO.println s!"T L17 c7 {table 512 L17.c7}"
#eval IO.println s!"T L17 c8 {table 512 L17.c8}"
#eval IO.println s!"T L17 c9 {table 512 L17.c9}"
#eval IO.println s!"T L17 c10 {table 512 L17.c10}"
#eval IO.println s!"T L17 c11 {table 512 L17.c11}"
#eval IO.println s!"T L17 c12 {table 512 L17.c12}"
#eval IO.println s!"T L17 c13 {table 512 L17.c13}"
#eval IO.println s!"T L17 c14 {table 512 L17.c14}"
#eval IO.println s!"T L17 c15 {table 512 L17.c15}"
#eval IO.println s!"T L18 intent {table 512 L18.intent}"
#eval IO.println s!"T L18 ai {table 512 L18.ai}"
#eval IO.println s!"T L19 intent {table 512 L19.intent}"
#eval IO.println s!"T L19 c0 {table 512 L19.c0}"
#eval IO.println s!"T L19 c1 {table 512 L19.c1}"
#eval IO.println s!"T L19 c2 {table 512 L19.c2}"
#eval IO.println s!"T L19 c3 {table 512 L19.c3}"
#eval IO.println s!"T L19 c4 {table 512 L19.c4}"
#eval IO.println s!"T L19 c5 {table 512 L19.c5}"
#eval IO.println s!"T L19 c6 {table 512 L19.c6}"
#eval IO.println s!"T L19 c7 {table 512 L19.c7}"
#eval IO.println s!"T L20 intent {table 64 L20.intent}"
#eval IO.println s!"T L20 ai {table 64 L20.ai}"

/-! ## 核验
  拼错的句子：给出一种情况，证明它和原话在那里一对一错。
  拼对的句子：证明它和原话在全部情况下都同对同错。
  挑错关：证明网页里用的两张真值表与定义完全一致。
-/
theorem L1_c0_counter : L1.c0 0 ∧ ¬ L1.intent 0 := by decide
theorem L1_c1_equiv : ∀ w, w < 8 → (L1.c1 w ↔ L1.intent w) := by decide
theorem L1_c2_counter : L1.c2 0 ∧ ¬ L1.intent 0 := by decide
theorem L1_c3_counter : L1.c3 1 ∧ ¬ L1.intent 1 := by decide
theorem L2_c0_counter : ¬ L2.c0 7 ∧ L2.intent 7 := by decide
theorem L2_c1_counter : L2.c1 73 ∧ ¬ L2.intent 73 := by decide
theorem L2_c2_equiv : ∀ w, w < 512 → (L2.c2 w ↔ L2.intent w) := by decide
theorem L2_c3_counter : L2.c3 1 ∧ ¬ L2.intent 1 := by decide
theorem L2_c4_counter : ¬ L2.c4 7 ∧ L2.intent 7 := by decide
theorem L2_c5_counter : L2.c5 273 ∧ ¬ L2.intent 273 := by decide
theorem L2_c6_counter : L2.c6 73 ∧ ¬ L2.intent 73 := by decide
theorem L2_c7_counter : L2.c7 1 ∧ ¬ L2.intent 1 := by decide
theorem L3_c0_counter : L3.c0 1 ∧ ¬ L3.intent 1 := by decide
theorem L3_c1_counter : L3.c1 6 ∧ ¬ L3.intent 6 := by decide
theorem L3_c2_counter : L3.c2 2 ∧ ¬ L3.intent 2 := by decide
theorem L3_c3_counter : L3.c3 73 ∧ ¬ L3.intent 73 := by decide
theorem L3_c4_counter : ¬ L3.c4 74 ∧ L3.intent 74 := by decide
theorem L3_c5_equiv : ∀ w, w < 512 → (L3.c5 w ↔ L3.intent w) := by decide
theorem L4_c0_counter : ¬ L4.c0 9 ∧ L4.intent 9 := by decide
theorem L4_c1_counter : ¬ L4.c1 9 ∧ L4.intent 9 := by decide
theorem L4_c2_counter : ¬ L4.c2 9 ∧ L4.intent 9 := by decide
theorem L4_c3_counter : L4.c3 10 ∧ ¬ L4.intent 10 := by decide
theorem L4_c4_equiv : ∀ w, w < 64 → (L4.c4 w ↔ L4.intent w) := by decide
theorem L4_c5_equiv : ∀ w, w < 64 → (L4.c5 w ↔ L4.intent w) := by decide
theorem L4_c6_counter : L4.c6 10 ∧ ¬ L4.intent 10 := by decide
theorem L4_c7_counter : L4.c7 11 ∧ ¬ L4.intent 11 := by decide
theorem L4_c8_counter : L4.c8 11 ∧ ¬ L4.intent 11 := by decide
theorem L4_c9_counter : L4.c9 11 ∧ ¬ L4.intent 11 := by decide
theorem L4_c10_counter : L4.c10 10 ∧ ¬ L4.intent 10 := by decide
theorem L4_c11_counter : L4.c11 11 ∧ ¬ L4.intent 11 := by decide
theorem L7_c0_counter : ¬ L7.c0 9 ∧ L7.intent 9 := by decide
theorem L7_c1_counter : ¬ L7.c1 9 ∧ L7.intent 9 := by decide
theorem L7_c2_counter : ¬ L7.c2 9 ∧ L7.intent 9 := by decide
theorem L7_c3_counter : L7.c3 10 ∧ ¬ L7.intent 10 := by decide
theorem L7_c4_counter : L7.c4 25 ∧ ¬ L7.intent 25 := by decide
theorem L7_c5_counter : L7.c5 25 ∧ ¬ L7.intent 25 := by decide
theorem L7_c6_counter : L7.c6 10 ∧ ¬ L7.intent 10 := by decide
theorem L7_c7_counter : L7.c7 25 ∧ ¬ L7.intent 25 := by decide
theorem L7_c8_counter : L7.c8 25 ∧ ¬ L7.intent 25 := by decide
theorem L7_c9_equiv : ∀ w, w < 64 → (L7.c9 w ↔ L7.intent w) := by decide
theorem L7_c10_counter : L7.c10 10 ∧ ¬ L7.intent 10 := by decide
theorem L7_c11_equiv : ∀ w, w < 64 → (L7.c11 w ↔ L7.intent w) := by decide
theorem L8_c0_counter : ¬ L8.c0 73 ∧ L8.intent 73 := by decide
theorem L8_c1_equiv : ∀ w, w < 512 → (L8.c1 w ↔ L8.intent w) := by decide
theorem L8_c2_counter : L8.c2 7 ∧ ¬ L8.intent 7 := by decide
theorem L8_c3_counter : L8.c3 1 ∧ ¬ L8.intent 1 := by decide
theorem L8_c4_counter : ¬ L8.c4 73 ∧ L8.intent 73 := by decide
theorem L8_c5_counter : L8.c5 21 ∧ ¬ L8.intent 21 := by decide
theorem L8_c6_counter : ¬ L8.c6 74 ∧ L8.intent 74 := by decide
theorem L8_c7_counter : L8.c7 1 ∧ ¬ L8.intent 1 := by decide
theorem L9_c0_counter : ¬ L9.c0 25 ∧ L9.intent 25 := by decide
theorem L9_c1_counter : L9.c1 10 ∧ ¬ L9.intent 10 := by decide
theorem L9_c2_counter : ¬ L9.c2 25 ∧ L9.intent 25 := by decide
theorem L9_c3_counter : ¬ L9.c3 9 ∧ L9.intent 9 := by decide
theorem L9_c4_equiv : ∀ w, w < 64 → (L9.c4 w ↔ L9.intent w) := by decide
theorem L9_c5_counter : L9.c5 10 ∧ ¬ L9.intent 10 := by decide
theorem L10_c0_counter : L10.c0 2 ∧ ¬ L10.intent 2 := by decide
theorem L10_c1_counter : L10.c1 98 ∧ ¬ L10.intent 98 := by decide
theorem L10_c2_counter : L10.c2 2 ∧ ¬ L10.intent 2 := by decide
theorem L10_c3_equiv : ∀ w, w < 512 → (L10.c3 w ↔ L10.intent w) := by decide
theorem L10_c4_counter : ¬ L10.c4 10 ∧ L10.intent 10 := by decide
theorem L10_c5_counter : ¬ L10.c5 10 ∧ L10.intent 10 := by decide
theorem L10_c6_equiv : ∀ w, w < 512 → (L10.c6 w ↔ L10.intent w) := by decide
theorem L10_c7_counter : L10.c7 2 ∧ ¬ L10.intent 2 := by decide
theorem L10_c8_counter : L10.c8 98 ∧ ¬ L10.intent 98 := by decide
def L5.intentTable : Nat := 13407807929942597099573082276125047674962491612408910673174102496459876702709339992266679755316964743974104085633069519698545371371194297389537858146058368
theorem L5_intent_table : ∀ w, w < 512 → decide (L5.intent w) = L5.intentTable.testBit w := by decide
def L5.aiTable : Nat := 13407807929942597099572610958408273485417115052318319521006280778908561827445542546742780145761442462032553281158857376310740354055440770315093133068632192
theorem L5_ai_table : ∀ w, w < 512 → decide (L5.ai w) = L5.aiTable.testBit w := by decide
def L6.intentTable : Nat := 18398668001051476737
theorem L6_intent_table : ∀ w, w < 64 → decide (L6.intent w) = L6.intentTable.testBit w := by decide
def L6.aiTable : Nat := 9277592187330931455
theorem L6_ai_table : ∀ w, w < 64 → decide (L6.ai w) = L6.aiTable.testBit w := by decide
theorem L11_c0_counter : ¬ L11.c0 1 ∧ L11.intent 1 := by decide
theorem L11_c1_counter : ¬ L11.c1 0 ∧ L11.intent 0 := by decide
theorem L11_c2_equiv : ∀ w, w < 8 → (L11.c2 w ↔ L11.intent w) := by decide
theorem L11_c3_counter : ¬ L11.c3 0 ∧ L11.intent 0 := by decide
theorem L11_c4_counter : ¬ L11.c4 0 ∧ L11.intent 0 := by decide
theorem L11_c5_counter : ¬ L11.c5 1 ∧ L11.intent 1 := by decide
theorem L12_c0_counter : L12.c0 9 ∧ ¬ L12.intent 9 := by decide
theorem L12_c1_equiv : ∀ w, w < 64 → (L12.c1 w ↔ L12.intent w) := by decide
theorem L12_c2_counter : L12.c2 9 ∧ ¬ L12.intent 9 := by decide
theorem L12_c3_counter : ¬ L12.c3 11 ∧ L12.intent 11 := by decide
theorem L12_c4_counter : L12.c4 9 ∧ ¬ L12.intent 9 := by decide
theorem L12_c5_counter : L12.c5 9 ∧ ¬ L12.intent 9 := by decide
theorem L12_c6_counter : ¬ L12.c6 10 ∧ L12.intent 10 := by decide
theorem L12_c7_counter : ¬ L12.c7 10 ∧ L12.intent 10 := by decide
def L13.intentTable : Nat := 18374403900871474688
theorem L13_intent_table : ∀ w, w < 64 → decide (L13.intent w) = L13.intentTable.testBit w := by decide
def L13.aiTable : Nat := 18373836492470266368
theorem L13_ai_table : ∀ w, w < 64 → decide (L13.ai w) = L13.aiTable.testBit w := by decide
theorem L14_c0_counter : L14.c0 1 ∧ ¬ L14.intent 1 := by decide
theorem L14_c1_counter : ¬ L14.c1 7 ∧ L14.intent 7 := by decide
theorem L14_c2_counter : ¬ L14.c2 7 ∧ L14.intent 7 := by decide
theorem L14_c3_counter : L14.c3 1 ∧ ¬ L14.intent 1 := by decide
theorem L14_c4_equiv : ∀ w, w < 8 → (L14.c4 w ↔ L14.intent w) := by decide
theorem L14_c5_counter : L14.c5 0 ∧ ¬ L14.intent 0 := by decide
theorem L14_c6_counter : ¬ L14.c6 3 ∧ L14.intent 3 := by decide
theorem L14_c7_counter : L14.c7 0 ∧ ¬ L14.intent 0 := by decide
def L15.intentTable : Nat := 232
theorem L15_intent_table : ∀ w, w < 8 → decide (L15.intent w) = L15.intentTable.testBit w := by decide
def L15.aiTable : Nat := 104
theorem L15_ai_table : ∀ w, w < 8 → decide (L15.ai w) = L15.aiTable.testBit w := by decide
def L16.intentTable : Nat := 10941278801264278360575254226039463697328525457550078986192630392110443927253624436031488
theorem L16_intent_table : ∀ w, w < 512 → decide (L16.intent w) = L16.intentTable.testBit w := by decide
def L16.aiTable : Nat := 13355228291001645553782188929089516129207795843858603173093224970136619949048316114122037409826629727495781282724725953841872924540312431366999908313726976
theorem L16_ai_table : ∀ w, w < 512 → decide (L16.ai w) = L16.aiTable.testBit w := by decide
theorem L17_c0_counter : ¬ L17.c0 1 ∧ L17.intent 1 := by decide
theorem L17_c1_counter : ¬ L17.c1 0 ∧ L17.intent 0 := by decide
theorem L17_c2_counter : L17.c2 273 ∧ ¬ L17.intent 273 := by decide
theorem L17_c3_counter : ¬ L17.c3 0 ∧ L17.intent 0 := by decide
theorem L17_c4_counter : L17.c4 7 ∧ ¬ L17.intent 7 := by decide
theorem L17_c5_counter : ¬ L17.c5 0 ∧ L17.intent 0 := by decide
theorem L17_c6_counter : L17.c6 7 ∧ ¬ L17.intent 7 := by decide
theorem L17_c7_counter : ¬ L17.c7 0 ∧ L17.intent 0 := by decide
theorem L17_c8_counter : ¬ L17.c8 1 ∧ L17.intent 1 := by decide
theorem L17_c9_counter : ¬ L17.c9 0 ∧ L17.intent 0 := by decide
theorem L17_c10_counter : L17.c10 273 ∧ ¬ L17.intent 273 := by decide
theorem L17_c11_counter : ¬ L17.c11 0 ∧ L17.intent 0 := by decide
theorem L17_c12_equiv : ∀ w, w < 512 → (L17.c12 w ↔ L17.intent w) := by decide
theorem L17_c13_counter : ¬ L17.c13 0 ∧ L17.intent 0 := by decide
theorem L17_c14_counter : L17.c14 7 ∧ ¬ L17.intent 7 := by decide
theorem L17_c15_counter : ¬ L17.c15 0 ∧ L17.intent 0 := by decide
def L18.intentTable : Nat := 13407807929758964831948305449183770641482726661931404288133408842516783166534941167982683953851941415669690401240409437641892737348866568180648224940408832
theorem L18_intent_table : ∀ w, w < 512 → decide (L18.intent w) = L18.intentTable.testBit w := by decide
def L18.aiTable : Nat := 13250069013107739039022136084534601403706958609648714255394235868453678415047373062589575324772147639319135849846011123322820033538650986324280402197348352
theorem L18_ai_table : ∀ w, w < 512 → decide (L18.ai w) = L18.aiTable.testBit w := by decide
theorem L19_c0_counter : L19.c0 98 ∧ ¬ L19.intent 98 := by decide
theorem L19_c1_counter : ¬ L19.c1 36 ∧ L19.intent 36 := by decide
theorem L19_c2_counter : L19.c2 98 ∧ ¬ L19.intent 98 := by decide
theorem L19_c3_counter : ¬ L19.c3 36 ∧ L19.intent 36 := by decide
theorem L19_c4_counter : L19.c4 2 ∧ ¬ L19.intent 2 := by decide
theorem L19_c5_counter : L19.c5 6 ∧ ¬ L19.intent 6 := by decide
theorem L19_c6_counter : L19.c6 2 ∧ ¬ L19.intent 2 := by decide
theorem L19_c7_equiv : ∀ w, w < 512 → (L19.c7 w ↔ L19.intent w) := by decide
def L20.intentTable : Nat := 9241421688590303745
theorem L20_intent_table : ∀ w, w < 64 → decide (L20.intent w) = L20.intentTable.testBit w := by decide
def L20.aiTable : Nat := 9277592187330931455
theorem L20_ai_table : ∀ w, w < 64 → decide (L20.ai w) = L20.aiTable.testBit w := by decide

/-! ## 检查：所有定理都没有用 sorry，也没有用 native_decide -/
#print axioms L1_c0_counter
#print axioms L1_c1_equiv
#print axioms L1_c2_counter
#print axioms L1_c3_counter
#print axioms L2_c0_counter
#print axioms L2_c1_counter
#print axioms L2_c2_equiv
#print axioms L2_c3_counter
#print axioms L2_c4_counter
#print axioms L2_c5_counter
#print axioms L2_c6_counter
#print axioms L2_c7_counter
#print axioms L3_c0_counter
#print axioms L3_c1_counter
#print axioms L3_c2_counter
#print axioms L3_c3_counter
#print axioms L3_c4_counter
#print axioms L3_c5_equiv
#print axioms L4_c0_counter
#print axioms L4_c1_counter
#print axioms L4_c2_counter
#print axioms L4_c3_counter
#print axioms L4_c4_equiv
#print axioms L4_c5_equiv
#print axioms L4_c6_counter
#print axioms L4_c7_counter
#print axioms L4_c8_counter
#print axioms L4_c9_counter
#print axioms L4_c10_counter
#print axioms L4_c11_counter
#print axioms L7_c0_counter
#print axioms L7_c1_counter
#print axioms L7_c2_counter
#print axioms L7_c3_counter
#print axioms L7_c4_counter
#print axioms L7_c5_counter
#print axioms L7_c6_counter
#print axioms L7_c7_counter
#print axioms L7_c8_counter
#print axioms L7_c9_equiv
#print axioms L7_c10_counter
#print axioms L7_c11_equiv
#print axioms L8_c0_counter
#print axioms L8_c1_equiv
#print axioms L8_c2_counter
#print axioms L8_c3_counter
#print axioms L8_c4_counter
#print axioms L8_c5_counter
#print axioms L8_c6_counter
#print axioms L8_c7_counter
#print axioms L9_c0_counter
#print axioms L9_c1_counter
#print axioms L9_c2_counter
#print axioms L9_c3_counter
#print axioms L9_c4_equiv
#print axioms L9_c5_counter
#print axioms L10_c0_counter
#print axioms L10_c1_counter
#print axioms L10_c2_counter
#print axioms L10_c3_equiv
#print axioms L10_c4_counter
#print axioms L10_c5_counter
#print axioms L10_c6_equiv
#print axioms L10_c7_counter
#print axioms L10_c8_counter
#print axioms L5_intent_table
#print axioms L5_ai_table
#print axioms L6_intent_table
#print axioms L6_ai_table
#print axioms L11_c0_counter
#print axioms L11_c1_counter
#print axioms L11_c2_equiv
#print axioms L11_c3_counter
#print axioms L11_c4_counter
#print axioms L11_c5_counter
#print axioms L12_c0_counter
#print axioms L12_c1_equiv
#print axioms L12_c2_counter
#print axioms L12_c3_counter
#print axioms L12_c4_counter
#print axioms L12_c5_counter
#print axioms L12_c6_counter
#print axioms L12_c7_counter
#print axioms L13_intent_table
#print axioms L13_ai_table
#print axioms L14_c0_counter
#print axioms L14_c1_counter
#print axioms L14_c2_counter
#print axioms L14_c3_counter
#print axioms L14_c4_equiv
#print axioms L14_c5_counter
#print axioms L14_c6_counter
#print axioms L14_c7_counter
#print axioms L15_intent_table
#print axioms L15_ai_table
#print axioms L16_intent_table
#print axioms L16_ai_table
#print axioms L17_c0_counter
#print axioms L17_c1_counter
#print axioms L17_c2_counter
#print axioms L17_c3_counter
#print axioms L17_c4_counter
#print axioms L17_c5_counter
#print axioms L17_c6_counter
#print axioms L17_c7_counter
#print axioms L17_c8_counter
#print axioms L17_c9_counter
#print axioms L17_c10_counter
#print axioms L17_c11_counter
#print axioms L17_c12_equiv
#print axioms L17_c13_counter
#print axioms L17_c14_counter
#print axioms L17_c15_counter
#print axioms L18_intent_table
#print axioms L18_ai_table
#print axioms L19_c0_counter
#print axioms L19_c1_counter
#print axioms L19_c2_counter
#print axioms L19_c3_counter
#print axioms L19_c4_counter
#print axioms L19_c5_counter
#print axioms L19_c6_counter
#print axioms L19_c7_equiv
#print axioms L20_intent_table
#print axioms L20_ai_table
