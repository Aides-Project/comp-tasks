function main(input, sdk) {
  const today = sdk.context.today
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) throw Error('Calendar day unavailable')
  return sdk.operations.read('list',{
    filter: {"status": "open"}, where:[{field:'due',op:'lte',value:today}],sort:'due',limit:25
  })
}
