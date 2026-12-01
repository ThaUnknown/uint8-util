import thirtyTwo from '@thaunknown/thirty-two'
import base32Decode from 'base32-decode'
import base32Encode from 'base32-encode'

import { arr2base32, base322arr } from '../../src/base32.js'
import { arr2text } from '../../src/util.js'

import { SIZES, measure, run, getData } from './_suite.ts'

export async function benchArr2base32 () {
  for (const size of SIZES) {
    const data = getData(size)
    const results: Array<{ name: string, ops: number }> = []

    results.push({ name: `arr2base32 lib             ${size}B`, ops: measure(() => arr2base32(data)) })
    results.push({ name: `arr2base32 thirty-two      ${size}B`, ops: measure(() => thirtyTwo.encode(data)) })
    results.push({ name: `arr2base32 thirty-two+text ${size}B`, ops: measure(() => arr2text(thirtyTwo.encode(data))) })
    results.push({ name: `arr2base32 base32-encode   ${size}B`, ops: measure(() => base32Encode(data, 'RFC4648')) })

    run(`arr2base32 ${size}B`, results)
  }
}

export async function benchBase322arr () {
  for (const size of SIZES) {
    const base32 = arr2base32(getData(size))
    const results: Array<{ name: string, ops: number }> = []

    results.push({ name: `base322arr lib             ${size}B`, ops: measure(() => base322arr(base32)) })
    results.push({ name: `base322arr thirty-two      ${size}B`, ops: measure(() => thirtyTwo.decode(base32)) })
    results.push({ name: `base322arr base32-decode   ${size}B`, ops: measure(() => base32Decode(base32, 'RFC4648')) })

    run(`base322arr ${size}B`, results)
  }
}
