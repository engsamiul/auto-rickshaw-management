using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using AutoRickshawGarage.Api.Data;
using AutoRickshawGarage.Api.Models;
using AutoRickshawGarage.Api.Dtos;


namespace AutoRickshawGarage.Api.Controllers;

public record DashboardSummaryDto(
    int TotalVehicles,
    int TotalDrivers,
    decimal TodaysCollection,
    decimal TodaysExpense,
    decimal NetBalance);

[ApiController]
[Authorize]
[Route("api/[controller]")]
public class DailyCollectionsController : ControllerBase
{
    private readonly AppDbContext _db;
    public DailyCollectionsController(AppDbContext db) => _db = db;

    // GET /api/dailycollections/summary
    [HttpGet("summary")]
    public async Task<ActionResult<DashboardSummaryDto>> GetSummary()
    {
        var start = DateTime.Today;
        var end = start.AddDays(1);

        var totalVehicles = await _db.Vehicles.CountAsync();
        var totalDrivers = await _db.Drivers.CountAsync();

        var todaysCollection = await _db.DailyCollections
            .Where(c => c.CollectionDate >= start && c.CollectionDate < end)
            .SumAsync(c => c.AmountCollected);

        var todaysExpense = await _db.Expenses
            .Where(e => e.ExpenseDate >= start && e.ExpenseDate < end)
            .SumAsync(e => e.Amount);

        return new DashboardSummaryDto(
            totalVehicles,
            totalDrivers,
            todaysCollection,
            todaysExpense,
            todaysCollection - todaysExpense);
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<DailyCollection>>> GetAll() =>
        await _db.DailyCollections.AsNoTracking()
            .OrderByDescending(c => c.CollectionDate)
            .ToListAsync();

    [HttpGet("{id:int}")]
    public async Task<ActionResult<DailyCollection>> GetById(int id)
    {
        var item = await _db.DailyCollections.FindAsync(id);
        return item is null ? NotFound() : item;
    }

    [HttpPost]
public async Task<ActionResult<DailyCollection>> Create(DailyCollection collection)
{
    var driver = await _db.Drivers.FindAsync(collection.DriverId);
    if (driver is null)
        return BadRequest($"Driver {collection.DriverId} not found.");

    if (!await _db.Vehicles.AnyAsync(v => v.Id == collection.VehicleId))
        return BadRequest($"Vehicle {collection.VehicleId} not found.");

    // Ignore any client-supplied values; the server is the source of truth
    collection.ExpectedRent = driver.DailyRent;
    collection.DueAmount = collection.ExpectedRent - collection.AmountCollected;

    _db.DailyCollections.Add(collection);
    await _db.SaveChangesAsync();

    return CreatedAtAction(nameof(GetById), new { id = collection.Id }, collection);
}

[HttpPut("{id}")]
public async Task<IActionResult> Update(int id, DailyCollection input)
{
    var existing = await _db.DailyCollections.FindAsync(id);
    if (existing is null) return NotFound();

    // Only re-snapshot the rent if the driver changed, so that later
    // changes to a driver's DailyRent don't rewrite past records
    if (existing.DriverId != input.DriverId)
    {
        var driver = await _db.Drivers.FindAsync(input.DriverId);
        if (driver is null)
            return BadRequest($"Driver {input.DriverId} not found.");

        existing.DriverId = input.DriverId;
        existing.ExpectedRent = driver.DailyRent;
    }

    if (existing.VehicleId != input.VehicleId)
    {
        if (!await _db.Vehicles.AnyAsync(v => v.Id == input.VehicleId))
            return BadRequest($"Vehicle {input.VehicleId} not found.");
        existing.VehicleId = input.VehicleId;
    }

    existing.CollectionDate = input.CollectionDate;
    existing.AmountCollected = input.AmountCollected;
    existing.Notes = input.Notes;

    existing.DueAmount = existing.ExpectedRent - existing.AmountCollected;

    await _db.SaveChangesAsync();
    return NoContent();
}

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var item = await _db.DailyCollections.FindAsync(id);
        if (item is null) return NotFound();

        _db.DailyCollections.Remove(item);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    // GET /api/dailycollections/monthly-report?year=2026&month=11
    [HttpGet("monthly-report")]
    public async Task<ActionResult<MonthlyReportDto>> GetMonthlyReport(
        [FromQuery] int year, [FromQuery] int month)
    {
        if (year < 2000 || year > 2100)
            return BadRequest("Year must be between 2000 and 2100.");
        if (month < 1 || month > 12)
            return BadRequest("Month must be between 1 and 12.");

        var start = new DateTime(year, month, 1);
        var end = start.AddMonths(1);

        var collectionsByVehicle = await _db.DailyCollections
            .AsNoTracking()
            .Where(c => c.CollectionDate >= start && c.CollectionDate < end)
            .GroupBy(c => c.VehicleId)
            .Select(g => new { VehicleId = g.Key, Total = g.Sum(c => c.AmountCollected) })
            .ToListAsync();

        var expensesByVehicle = await _db.Expenses
            .AsNoTracking()
            .Where(e => e.ExpenseDate >= start && e.ExpenseDate < end)
            .GroupBy(e => e.VehicleId)
            .Select(g => new { VehicleId = g.Key, Total = g.Sum(e => e.Amount) })
            .ToListAsync();

        var vehicleIds = collectionsByVehicle.Select(x => x.VehicleId)
            .Union(expensesByVehicle.Select(x => x.VehicleId))
            .ToList();

        var vehicles = await _db.Vehicles
            .AsNoTracking()
            .Where(v => vehicleIds.Contains(v.Id))
            .Select(v => new { v.Id, v.RegistrationNumber })
            .ToListAsync();

        var breakdown = vehicles
            .Select(v =>
            {
                var collection = collectionsByVehicle
                    .FirstOrDefault(x => x.VehicleId == v.Id)?.Total ?? 0m;
                var expense = expensesByVehicle
                    .FirstOrDefault(x => x.VehicleId == v.Id)?.Total ?? 0m;

                return new VehicleMonthlyBreakdownDto
                {
                    VehicleId = v.Id,
                    RegistrationNumber = v.RegistrationNumber,
                    TotalCollection = collection,
                    TotalExpense = expense,
                    NetProfit = collection - expense
                };
            })
            .OrderByDescending(v => v.NetProfit)
            .ToList();

        var totalCollection = breakdown.Sum(v => v.TotalCollection);
        var totalExpense = breakdown.Sum(v => v.TotalExpense);

        return Ok(new MonthlyReportDto
        {
            Year = year,
            Month = month,
            TotalCollection = totalCollection,
            TotalExpense = totalExpense,
            NetProfit = totalCollection - totalExpense,
            Vehicles = breakdown
        });
    }
}
