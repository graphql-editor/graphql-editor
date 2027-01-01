import { transition } from "@/vars";
import styled from "@emotion/styled";

export const NodeFieldContainer = styled.div<{
  active?: boolean;
  fromInterface?: boolean;
}>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.xs};
  color: ${({ theme }) => theme.text.default};
  margin: 0;
  min-height: 40px;
  box-sizing: border-box;
  padding: 0 ${({ theme }) => theme.space.md};
  font-size: ${({ theme }) => theme.fontSize.body};
  font-weight: 500;
  line-height: 16px;
  transition: border-color 0.25s ease-in-out;
  position: relative;
  border: 1px solid
    ${({ theme, active }) =>
      active ? theme.neutrals.L6 : `${theme.neutrals.L6}00`};
  [data-id="field-name"] {
    font-size: ${({ theme }) => theme.fontSize.body};
    font-weight: 500;
    line-height: 16px;
    gap: ${({ theme }) => theme.space.xxs};
  }
  [data-id="field-type"] {
    font-size: ${({ theme }) => theme.fontSize.caption};
    line-height: 16px;
  }
  .field-actions {
    opacity: 0;
    pointer-events: none;
    align-items: center;
  }
  .opener-icon {
    transition: all 0.25s ease-in-out;
    opacity: 0;
  }
  .node-field-port {
    opacity: ${({ active }) => (active ? 1.0 : 0)};
    pointer-events: ${({ active }) => (active ? "all" : "none")};
    color: ${({ theme }) => theme.text.default};
    transition: ${transition};
    box-sizing: border-box;
    height: 24px;
    max-height: 24px;
    padding: 0;
    :hover {
      color: ${({ theme }) => theme.text.active};
    }
    .opener-icon {
      opacity: 1;
    }
  }

  :hover {
    border: 1px solid ${({ theme }) => theme.neutrals.L6};
    .node-field-port {
      opacity: 1;
      pointer-events: all;
    }
    .field-actions {
      opacity: 1;
      pointer-events: auto;
    }
  }
`;
