using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using AutoRickshawGarage.Api.Data;
using AutoRickshawGarage.Api.Models;


namespace AutoRickshawGarage.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public class ExpensesController : ControllerBase
{
    private readonly AppDbContext _db;
    public ExpensesController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Expense>>> GetAll() =>
        await _db.Expenses.AsNoTracking()
            .OrderByDescending(e => e.ExpenseDate)
            .ToListAsync();

    [HttpGet("{id:int}")]
    public async Task<ActionResult<Expense>> GetById(int id)
    {
        var item = await _db.Expenses.FindAsync(id);
        return item is null ? NotFound() : item;
    }

    [HttpPost]
    public async Task<ActionResult<Expense>> Create(Expense model)
    {
        _db.Expenses.Add(model);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = model.Id }, model);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, Expense model)
    {
        if (id != model.Id) return BadRequest("Id mismatch.");
        if (!await _db.Expenses.AnyAsync(x => x.Id == id)) return NotFound();

        _db.Entry(model).State = EntityState.Modified;
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var item = await _db.Expenses.FindAsync(id);
        if (item is null) return NotFound();

        _db.Expenses.Remove(item);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}