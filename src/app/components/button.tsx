import React from "react";

type ButtonProps = {
  clickButton: (num: number) => void;
}

export default function Button({ clickButton }: ButtonProps) {
  const onClickBtn = ():  void => {
    clickButton(20);
  };
  return (
    <button onClick={onClickBtn} className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded">
      Button
    </button>
  );
}