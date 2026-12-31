import { expect, it } from "vitest";
import { readEffect, presets } from "@/contracts/effect";
it("accepts the editor presets and rejects unknown fields and unsafe values",()=>{
 for (const effect of Object.values(presets)) expect(readEffect(JSON.stringify(effect))).toEqual(effect);
 for (const change of [{count:41},{count:-1},{seconds:0},{kind:"constructor"},{kind:"script"},{color:"url(foo)"},{code:"alert()"}])
   expect(readEffect(JSON.stringify({...presets.snow,...change}))).toBeNull();
});
