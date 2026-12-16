import { Children, useEffect } from "react";
import { createContext, useState } from "react";

export const InFamilyTreeContext = createContext({
    isInFamilyTree: false,
    setIsInFamilyTree: () => {}
});

export function InFamilyTreeProvider({children, initialValue = false}) {
    const [isInFamilyTree, setIsInFamilyTree] = useState(initialValue);

    useEffect(() => {
        setIsInFamilyTree(initialValue);

    }, [initialValue]);

    return (
        <InFamilyTreeContext.Provider value={{isInFamilyTree, setIsInFamilyTree}}>
            {children}
        </InFamilyTreeContext.Provider>
    );
}