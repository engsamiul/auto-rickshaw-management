using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using AutoRickshawGarage.Api.Data;
using AutoRickshawGarage.Api.Models;



namespace AutoRickshawGarage.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public class VehiclesController : ControllerBase
{
    private readonly AppDbContext _db;
    public VehiclesController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Vehicle>>> GetAll() =>
        await _db.Vehicles.AsNoTracking().ToListAsync();

    [HttpGet("{id:int}")]
    public async Task<ActionResult<Vehicle>> GetById(int id)
    {
        var item = await _db.Vehicles.FindAsync(id);
        return item is null ? NotFound() : item;
    }

    [HttpPost]
    public async Task<ActionResult<Vehicle>> Create(Vehicle model)
    {
        _db.Vehicles.Add(model);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = model.Id }, model);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, Vehicle model)
    {
        if (id != model.Id) return BadRequest("Id mismatch.");
        if (!await _db.Vehicles.AnyAsync(x => x.Id == id)) return NotFound();

        _db.Entry(model).State = EntityState.Modified;
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var item = await _db.Vehicles.FindAsync(id);
        if (item is null) return NotFound();

        _db.Vehicles.Remove(item);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}