import Referee

/-! 第二步（认证）：裁判给出的每个判定都由 Lean 内核检查，不依赖搜索代码是否正确。 -/

-- 玩家 A 的漏洞世界：命题成立但本意不成立
theorem counterA : playerA 36 ∧ ¬ ref 36 := by decide
-- 玩家 B 的漏洞世界
theorem counterB : playerB 73 ∧ ¬ ref 73 := by decide

set_option maxRecDepth 1000000 in
-- 玩家 C：在全部 512 个 3 人世界上与本意等价
theorem equivC : ∀ w, w < 512 → (playerC w ↔ ref w) := by decide

#print axioms counterA
#print axioms counterB
#print axioms equivC
