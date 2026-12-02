using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using AutoRickshawGarage.Api.Data;
using AutoRickshawGarage.Api.Models;
using AutoRickshawGarage.Api.Dtos;

namespace AutoRickshawGarage.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public class DriversController : ControllerBase
{
    private readonly AppDbContext _db;
    public DriversController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Driver>>> GetAll() =>
        await _db.Drivers.AsNoTracking().ToListAsync();

    [HttpGet("{id:int}")]
    public async Task<ActionResult<Driver>> GetById(int id)
    {
        var item = await _db.Drivers.FindAsync(id);
        return item is null ? NotFound() : item;
    }

    [HttpPost]
    public async Task<ActionResult<Driver>> Create(Driver model)
    {
        _db.Drivers.Add(model);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = model.Id }, model);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, Driver model)
    {
        if (id != model.Id) return BadRequest("Id mismatch.");
        if (!await _db.Drivers.AnyAsync(x => x.Id == id)) return NotFound();

        _db.Entry(model).State = EntityState.Modified;
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var item = await _db.Drivers.FindAsync(id);
        if (item is null) return NotFound();

        _db.Drivers.Remove(item);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet("dues-summary")]
    public async Task<ActionResult<IEnumerable<DriverDuesSummaryDto>>> GetDuesSummary()
    {
        var summary = await _db.DailyCollections
            .GroupBy(c => c.DriverId)
            .Select(g => new
            {
                DriverId = g.Key,
                TotalExpectedRent = g.Sum(c => c.ExpectedRent),
                TotalPaid = g.Sum(c => c.AmountCollected),
                TotalDue = g.Sum(c => c.DueAmount)
            })
            .Join(_db.Drivers,
                  g => g.DriverId,
                  d => d.Id,
                  (g, d) => new DriverDuesSummaryDto
                  {
                      DriverId = g.DriverId,
                      FullName = d.FullName,
                      PhoneNumber = d.PhoneNumber,
                      TotalExpectedRent = g.TotalExpectedRent,
                      TotalPaid = g.TotalPaid,
                      TotalDue = g.TotalDue
                  })
            .OrderByDescending(x => x.TotalDue)
            .ToListAsync();

        return Ok(summary);
    }
}
