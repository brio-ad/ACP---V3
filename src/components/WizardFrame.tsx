import type { ReactNode } from "react";
import { Button, cx } from "./ui";
import { ActionFooter, FooterStep } from "./FormLayout";

export function WizardFrame({
  stepNumber,
  onEdit,
  children,
  footerRight,
  fitTable = false,
}: {
  stepNumber: number;
  onEdit?: () => void;
  children: ReactNode;
  footerRight: ReactNode;
  fitTable?: boolean;
}) {
  return (
    <div className={cx("flex min-w-0 flex-1 flex-col", fitTable && "min-h-min")}>
      <div className={cx("min-w-0 flex-1 px-5 pb-5", fitTable && "flex min-h-min flex-col")}>
        {children}
      </div>
      <ActionFooter
        left={<>{onEdit && <Button onClick={onEdit}>Edit assignment</Button>}</>}
        center={<FooterStep number={stepNumber} />}
        right={footerRight}
      />
    </div>
  );
}

export function StepHeading({
  title,
  description,
  className = "mb-4",
}: {
  title: string;
  description: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <h2 className="text-brio-title font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-brio-muted">{description}</p>
    </div>
  );
}
